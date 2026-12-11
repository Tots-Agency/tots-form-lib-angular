import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Validators } from '@angular/forms';
import { StringFieldComponent, TotsFieldForm } from '@tots/form';
import { Observable, Subject, of, throwError } from 'rxjs';

import { TotsConfigDynamicWizardForm, TotsConfigWizardForm } from '../../entities/tots-config-wizard-form';
import { TotsFormWizardModule } from '../../form-wizard.module';
import { TotsFormWizardComponent } from './form-wizard.component';

const TITLE: TotsFieldForm = { key: 'title', component: StringFieldComponent, label: 'Title' };
const SUBTITLE: TotsFieldForm = { key: 'subtitle', component: StringFieldComponent, label: 'Subtitle' };
const SUMMARY: TotsFieldForm = { key: 'summary', component: StringFieldComponent, label: 'Summary' };

describe('TotsFormWizardComponent', () => {
  let component: TotsFormWizardComponent;
  let fixture: ComponentFixture<TotsFormWizardComponent>;

  const create = (config: TotsConfigWizardForm): void => {
    fixture = TestBed.createComponent(TotsFormWizardComponent);
    component = fixture.componentInstance;
    component.config = config;
    fixture.detectChanges();
  };

  /** Keys of the controls each step form has, in the order of the steps */
  const controlsByStep = (): Array<Array<string>> =>
    component.forms.map(form => Object.keys(form.group.controls));

  const visibleLabels = (): Array<string> =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('tots-form mat-label')).map(label => label.textContent!.trim());

  const buildStaticConfig = (): TotsConfigWizardForm => {
    const config = new TotsConfigWizardForm();
    config.title = 'Wizard';
    config.item = {};
    config.steps = [
      { key: 'one', title: 'One', fields: [TITLE] },
      { key: 'two', title: 'Two', fields: [SUBTITLE] },
    ];
    return config;
  };

  const buildDynamicConfig = (onChange: (stepIndex: number) => Observable<Array<TotsFieldForm>>): TotsConfigDynamicWizardForm => {
    const config = new TotsConfigDynamicWizardForm();
    config.title = 'Dynamic wizard';
    config.item = {};
    config.onChange = onChange;
    config.steps = [
      { key: 'one', title: 'One', fields: [] },
      { key: 'two', title: 'Two', fields: [] },
    ];
    return config;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [TotsFormWizardModule] }).compileComponents();
  });

  it('should create with the fields of a static config', () => {
    create(buildStaticConfig());

    expect(component).toBeTruthy();
    expect(controlsByStep()).toEqual([['title'], ['subtitle']]);
    expect(visibleLabels()).toEqual(['Title']);
  });

  it('asks a dynamic config for the fields of the first step when it starts', () => {
    const onChange = jasmine.createSpy('onChange').and.callFake((stepIndex: number) => of(stepIndex === 0 ? [TITLE] : [SUBTITLE]));
    const config = buildDynamicConfig(onChange);

    create(config);
    fixture.detectChanges();

    expect(onChange).toHaveBeenCalledOnceWith(0);
    expect(config.steps[0].fields).toEqual([TITLE]);
    expect(controlsByStep()).toEqual([['title'], []]);
    expect(visibleLabels()).toEqual(['Title']);
  });

  it('asks a dynamic config for the fields of a step when the wizard moves to it', () => {
    const onChange = jasmine.createSpy('onChange').and.callFake((stepIndex: number) => of(stepIndex === 0 ? [TITLE] : [SUBTITLE]));
    const config = buildDynamicConfig(onChange);
    create(config);

    component.nextStep();
    fixture.detectChanges();

    expect(onChange.calls.allArgs()).toEqual([[0], [1]]);
    expect(config.steps[1].fields).toEqual([SUBTITLE]);
    expect(controlsByStep()).toEqual([['title'], ['subtitle']]);
  });

  it('renders the new fields when a step is loaded again with different ones', () => {
    let firstStepFields = [TITLE];
    const config = buildDynamicConfig(stepIndex => of(stepIndex === 0 ? firstStepFields : [SUBTITLE]));
    create(config);
    component.nextStep();
    fixture.detectChanges();

    firstStepFields = [SUMMARY];
    component['onClickBack']();
    fixture.detectChanges();

    expect(controlsByStep()).toEqual([['summary'], ['subtitle']]);
    expect(component.getActiveGroup().contains('summary')).toBeTrue();
    expect(component.getActiveGroup().contains('title')).toBeFalse();
  });

  it('keeps the values already saved in the item when a step is loaded again', () => {
    const config = buildDynamicConfig(stepIndex => of(stepIndex === 0 ? [{ ...TITLE }] : [SUBTITLE]));
    config.item = { title: 'Saved title' };
    create(config);
    component.nextStep();
    fixture.detectChanges();

    component['onClickBack']();
    fixture.detectChanges();

    expect(component.getActiveGroup().get('title')?.value).toBe('Saved title');
  });

  it('gives the group of the step that is being shown', () => {
    create(buildStaticConfig());

    expect(component.getActiveGroup().contains('title')).toBeTrue();

    component.nextStep();
    fixture.detectChanges();

    expect(component.getActiveGroup().contains('subtitle')).toBeTrue();
    expect(component.getActiveGroup().contains('title')).toBeFalse();
  });

  it('does not let the user continue while the form of the step is invalid', () => {
    const config = buildStaticConfig();
    config.steps[1].fields = [{ ...SUBTITLE, validators: [Validators.required] }];
    create(config);

    expect(component['isNextSubmitDisabled']()).toBeFalse();

    component.nextStep();
    fixture.detectChanges();

    expect(component['isNextSubmitDisabled']()).toBeTrue();
  });

  it('does not let the user continue while the fields of the step are still loading', () => {
    const pending = new Subject<Array<TotsFieldForm>>();
    create(buildDynamicConfig(() => pending));

    expect(component['isNextSubmitDisabled']()).toBeTrue();

    pending.next([TITLE]);
    pending.complete();
    fixture.detectChanges();

    expect(component['isNextSubmitDisabled']()).toBeFalse();
  });

  it('ignores the fields of a step the user already left', () => {
    const requests: Array<Subject<Array<TotsFieldForm>>> = [];
    const config = buildDynamicConfig(() => {
      const request = new Subject<Array<TotsFieldForm>>();
      requests.push(request);
      return request;
    });
    create(config);

    component.nextStep();
    requests[0].next([TITLE]);
    requests[1].next([SUBTITLE]);
    fixture.detectChanges();

    expect(config.steps[0].fields).toEqual([]);
    expect(config.steps[1].fields).toEqual([SUBTITLE]);
  });

  it('keeps the fields of the step and lets the user go on when the request fails', () => {
    const config = buildDynamicConfig(() => throwError(() => new Error('Network down')));
    config.steps[0].fields = [TITLE];

    create(config);
    fixture.detectChanges();

    expect(controlsByStep()[0]).toEqual(['title']);
    expect(component['isNextSubmitDisabled']()).toBeFalse();
  });

  it('stops listening to a pending request once the wizard is destroyed', () => {
    const pending = new Subject<Array<TotsFieldForm>>();
    const config = buildDynamicConfig(() => pending);
    create(config);

    fixture.destroy();

    expect(pending.observed).toBeFalse();
  });

  it('treats any config with an onChange as dynamic, whatever its class', () => {
    const config = Object.assign(buildStaticConfig(), {
      steps: [{ key: 'one', title: 'One', fields: [] }],
      onChange: () => of([SUMMARY]),
    });

    create(config);
    fixture.detectChanges();

    expect(controlsByStep()).toEqual([['summary']]);
  });

  it('does not ask a static config for fields', () => {
    const config = buildStaticConfig();

    create(config);
    component.nextStep();
    fixture.detectChanges();

    expect(config.steps[0].fields).toEqual([TITLE]);
    expect(config.steps[1].fields).toEqual([SUBTITLE]);
  });
});
