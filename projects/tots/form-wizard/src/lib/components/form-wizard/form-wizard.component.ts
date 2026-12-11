import { AfterViewInit, ChangeDetectorRef, Component, EventEmitter, Inject, Input, OnDestroy, Output, QueryList, ViewChild, ViewChildren, ChangeDetectionStrategy } from '@angular/core';
import { TotsConfigDynamicWizardForm, TotsConfigWizardForm, TotsStepWizard } from '../../entities/tots-config-wizard-form';
import { TotsActionForm, TotsFormButtonMatDirective, TotsFormComponent } from '@tots/form';
import { StepperOrientation, StepperSelectionEvent } from '@angular/cdk/stepper';
import { FormGroup } from '@angular/forms';
import { TOTS_WIZARD_FORM_DEFAULT_CONFIG, TotsWizardFormDefaultConfig } from '../../entities/tots-wizard-form-default-config';
import { MatStepper } from '@angular/material/stepper';
import { catchError, EMPTY, finalize, map, Subject, switchMap, takeUntil } from 'rxjs';

@Component({
  selector: 'tots-form-wizard',
  templateUrl: './form-wizard.component.html',
  styleUrls: ['./form-wizard.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class TotsFormWizardComponent implements AfterViewInit, OnDestroy {

  /** Every step renders its own form, in the order of the steps */
  @ViewChildren('form') forms!: QueryList<TotsFormComponent>;
  @ViewChild(MatStepper) stepper! : MatStepper;

  @Input() config!: TotsConfigWizardForm;

  @Output() onAction = new EventEmitter<TotsActionForm>();

  selectedIndex: number = 0;

  /** True while a dynamic config is being asked for the fields of the current step */
  protected isLoadingFields = false;
  /** Steps whose fields have to be requested, a new one cancels the request in progress */
  private dynamicStep$ = new Subject<number>();
  private destroy$ = new Subject<void>();

  constructor(
    protected changeDetector: ChangeDetectorRef,
    @Inject(TOTS_WIZARD_FORM_DEFAULT_CONFIG) protected defaultConfig:TotsWizardFormDefaultConfig
  ) {
  }

  //#region Init
  ngOnInit(): void {
    this.listenDynamicSteps();
    this.loadDynamicFields(this.selectedIndex);
    // Emit Action
    this.onAction.emit({ key: 'load-item', item: this.currentStep });
  }
  ngAfterViewInit() {
    // Not allowed anymore
    //this.stepper._getIndicatorType = ()=> 'number';

    // The buttons depend on the forms, which only exist once the view is rendered
    this.changeDetector.detectChanges();
  }
  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
  //#endregion

  //#region Getters
  /** Form of the step that is being shown. It does not exist until the view is rendered */
  get form() : TotsFormComponent {
    return this.forms?.get(this.selectedIndex)!;
  }

  protected get currentStep() : TotsStepWizard {
    return this.config.steps[this.selectedIndex];
  }

  protected get backButtonCaption() : string | undefined {
    return this.config.backButtonCaption || this.defaultConfig.backButtonCaption;
  }
  protected get backButtonColor() : string {
    return this.defaultConfig.backButtonColor || "";
  }
  protected get backButtonDirectiveClass() : string | undefined {
    return this.getMaterialButtonClasses(this.defaultConfig.backButtonMaterialDirective);
  }

  protected get nextStepButtonCaption() : string | undefined {
    if (this.currentStep.isLoading)
      return this.defaultConfig.loadingCaption;
    return this.config.nextStepButtonCaption || this.defaultConfig.nextStepButtonCaption!;
  }
  protected get submitButtonCaption() : string | undefined {
    if (this.currentStep.isLoading)
      return this.defaultConfig.loadingCaption;
    return this.config.submitButtonCaption || this.defaultConfig.submitButtonCaption;
  }
  protected get nextSubmitStepButtonColor() : string {
    return this.defaultConfig.nextSubmitButtonColor || "";
  }
  protected get nextSubmitButtonDirectiveClass() : string | undefined {
    return this.getMaterialButtonClasses(this.defaultConfig.nextSubmitButtonMaterialDirective);
  }

  protected get skipButtonCaption() : string | undefined {
    return this.config.skipButtonCaption || this.defaultConfig.skipButtonCaption;
  }
  protected get skipButtonColor() : string {
    return this.defaultConfig.skipButtonColor || "";
  }
  protected get skipButtonDirectiveClass() : string | undefined {
    return this.getMaterialButtonClasses(this.defaultConfig.skipButtonMaterialDirective);
  }

  protected get loadingCaption() : string | undefined {
    return this.defaultConfig.loadingCaption;
  }

  protected get stepperPosition() : "top"|"side" {
    return this.config.stepperPosition || this.defaultConfig.stepperPosition;
  }

  protected get stepperOrientation() : StepperOrientation {
    return this.stepperPosition == "top" ? "horizontal" : "vertical";
  }
  //#endregion

  private getMaterialButtonClasses(directive:TotsFormButtonMatDirective|undefined) {
    switch (directive) {
      case "mat-button" : return "mat-mdc-button";
      case "mat-flat-button" : return "mat-mdc-unelevated-button mdc-button--unelevated";
      case "mat-raised-button" : return "mat-mdc-raised-button mdc-button--raised";
      case "mat-stroked-button" : return "mat-mdc-outlined-button mdc-button--outlined";
      default : return undefined;
    }
  }

  protected onClickBack() {
    this.onClickItem(this.config.steps[this.selectedIndex-1]);
  }

  protected onClickContinue() {
    this.onAction.emit({ key: 'next-step', item: this.currentStep });
  }

  protected onClickSave() {
    this.onAction.emit({ key: 'submit', item: this.config.item });
  }

  protected onStepChange(stepEvent: StepperSelectionEvent) {
    // The stepper also reports the changes the wizard itself made: those fields are already requested
    const isOwnChange = stepEvent.selectedIndex === this.selectedIndex;
    this.onClickItem(this.config.steps[stepEvent.selectedIndex], !isOwnChange);
  }

  private onClickItem(step: TotsStepWizard, loadFields: boolean = true) {
    // Set active step
    this.config.steps.forEach(i => i.isSelected = false);
    step.isSelected = true;

    // Load Forms
    const stepIndex = this.config.steps.indexOf(step);
    if (loadFields) {
      this.loadDynamicFields(stepIndex);
    }
    this.selectedIndex = stepIndex;
    this.changeDetector.detectChanges();

    // Emit Action
    this.onAction.emit({ key: 'load-item', item: step });
  }

  /**
   * A dynamic config is asked for the fields of a step every time the step is shown.
   * It is recognised by its `onChange`, not by its class: an app can end up with two
   * copies of the class (for instance the library and its sources) and `instanceof` fails.
   */
  private loadDynamicFields(stepIndex: number) {
    if (typeof (this.config as TotsConfigDynamicWizardForm).onChange !== 'function') {
      return;
    }

    this.dynamicStep$.next(stepIndex);
  }

  private listenDynamicSteps() {
    this.dynamicStep$.pipe(
      switchMap(stepIndex => {
        this.isLoadingFields = true;
        return (this.config as TotsConfigDynamicWizardForm).onChange!(stepIndex).pipe(
          map(fields => ({ stepIndex, fields })),
          // A failed request leaves the step with the fields it had
          catchError(() => EMPTY),
          finalize(() => {
            this.isLoadingFields = false;
            this.changeDetector.detectChanges();
          }),
        );
      }),
      takeUntil(this.destroy$),
    ).subscribe(({ stepIndex, fields }) => {
      this.config.steps[stepIndex].fields = fields;
      this.changeDetector.detectChanges();
    });
  }

  protected isNextSubmitDisabled(): boolean {
    return this.form == undefined || this.isLoadingFields || this.form.group.invalid || !!this.currentStep.isLoading;
  }

  protected onActionForm(action: TotsActionForm) {
    let newAction = new TotsActionForm();
    newAction.key = action.key;
    newAction.item = action.item;
    this.onAction.emit(newAction);
  }


  //#region Public
  getActiveGroup(): FormGroup {
    if(this.form == undefined){
      return new FormGroup({});
    }

    return this.form.group;
  }
  nextStep() {
    this.onClickItem(this.config.steps[this.selectedIndex+1]);
  }
  //#endregion
}
