import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { TotsFormComponent } from '../../components/tots-form/tots-form.component';
import { TotsModalConfig } from '../../entities/tots-modal-config';
import { StringFieldComponent } from '../../fields/string-field/string-field.component';
import { TotsFormModule } from '../../form.module';
import { TotsFormModalComponent } from './tots-form-modal.component';

describe('TotsFormModalComponent', () => {
  let component: TotsFormModalComponent;
  let fixture: ComponentFixture<TotsFormModalComponent>;
  let config: TotsModalConfig;

  beforeEach(async () => {
    config = new TotsModalConfig();
    config.title = 'Edit title';
    config.item = { title: 'Hello' };
    config.fields = [{ key: 'title', component: StringFieldComponent, label: 'Title' }];

    await TestBed.configureTestingModule({
      imports: [TotsFormModule],
      providers: [
        { provide: MatDialogRef, useValue: {} },
        { provide: MAT_DIALOG_DATA, useValue: config },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TotsFormModalComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('exposes the form it renders', () => {
    expect(component.totsForm instanceof TotsFormComponent).toBeTrue();
    expect(component.totsForm.fields).toBe(config.fields);
    expect(component.totsForm.getFormGroup().get('title')?.value).toBe('Hello');
  });
});
