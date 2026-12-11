import { Component, OnInit, ViewChild, ChangeDetectionStrategy } from '@angular/core';
import { Validators } from '@angular/forms';
import { StringFieldComponent, TotsActionForm } from '@tots/form';
import { of } from 'rxjs';
import { TotsConfigDynamicWizardForm, TotsConfigWizardForm } from 'projects/tots/form-wizard/src/lib/entities/tots-config-wizard-form';
import { TotsFormWizardComponent } from 'projects/tots/form-wizard/src/public-api';

@Component({
  selector: 'app-form-wizard',
  templateUrl: './form-wizard.component.html',
  styleUrls: ['./form-wizard.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FormWizardComponent implements OnInit {

  config!: TotsConfigWizardForm;
  configDynamic!: TotsConfigDynamicWizardForm;
  @ViewChild("wizardForm") wizardForm! : TotsFormWizardComponent;
  @ViewChild("wizardFormDynamic") wizardFormDynamic! : TotsFormWizardComponent;

  constructor() { }

  ngOnInit(): void {
    this.loadConfig();
    this.loadConfigDynamic();
  }

  onActionForm(action: TotsActionForm) {
    if(action.key == 'next-step'){
      action.item.isLoading = true;
      setTimeout(() => {
        action.item.isLoading = false;
        this.wizardForm.nextStep();
      }, 2000);
    }
  }

  onActionFormDynamic(action: TotsActionForm) {
    if(action.key == 'next-step'){
      this.wizardFormDynamic.nextStep();
    }
  }

  loadConfig() {
    this.config = new TotsConfigWizardForm();
    this.config.title = 'Form Wizard Title';
    this.config.item = { subtitle: 'Testing' };
    this.config.stepperPosition = "side";
    this.config.backButtonCaption = "ATRÁS (por config)";
    this.config.steps = [
      {
        key: 'step-one',
        title: 'Step One',
        fields: [
          { key: 'title', component: StringFieldComponent, label: 'Titulo' },
          //{ key: 'title', component: StringFieldComponent, label: 'Titulo', validators: [Validators.required], extra: { caption: 'Este se mostrara publicamente...', icon: 'home' }, errors: [{ name: 'required', message: 'You must enter a value' }] },
        ]
      },
      {
        key: 'step-two',
        title: 'Step Two',
        fields: [
          { key: 'subtitle', component: StringFieldComponent, label: 'Subtitle', validators: [Validators.required], extra: { caption: 'Este se mostrara publicamente...', icon: 'home' }, errors: [{ name: 'required', message: 'You must enter a value' }] },
        ]
      }

    ];
  }

  /** The fields of each step are requested when the wizard shows the step */
  loadConfigDynamic() {
    this.configDynamic = new TotsConfigDynamicWizardForm();
    this.configDynamic.title = 'Form Wizard Dynamic';
    this.configDynamic.item = { subtitle: 'Testing' };
    this.configDynamic.onChange = (stepIndex: number) => of(stepIndex == 0 ?
      [{ key: 'title', component: StringFieldComponent, label: 'Titulo dinámico' }] :
      [{ key: 'subtitle', component: StringFieldComponent, label: 'Subtitle dinámico', validators: [Validators.required], errors: [{ name: 'required', message: 'You must enter a value' }] }]
    );
    this.configDynamic.steps = [
      { key: 'step-one', title: 'Step One', fields: [] },
      { key: 'step-two', title: 'Step Two', fields: [] }
    ];
  }
}
