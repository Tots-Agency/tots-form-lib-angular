import { Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';

import { TotsFormComponent } from '../lib/components/tots-form/tots-form.component';
import { TotsFieldForm } from '../lib/entities/tots-field-form';
import { TotsFormModule } from '../lib/form.module';

/** Fields are created by the form, so they are tested through a real form */
export const configureFormTesting = (): Promise<void> =>
  TestBed.configureTestingModule({ imports: [TotsFormModule] }).compileComponents();

export const renderForm = (fields: Array<TotsFieldForm>, item?: unknown): ComponentFixture<TotsFormComponent> => {
  const fixture = TestBed.createComponent(TotsFormComponent);
  fixture.componentInstance.fields = fields;
  fixture.componentInstance.item = item;
  fixture.detectChanges();
  return fixture;
};

export const fieldOf = <T>(fixture: ComponentFixture<TotsFormComponent>, component: Type<T>): T =>
  fixture.debugElement.query(By.directive(component)).componentInstance;

export const textOf = (fixture: ComponentFixture<unknown>, selector: string): string | undefined =>
  (fixture.nativeElement as HTMLElement).querySelector(selector)?.textContent?.trim();

export const exists = (fixture: ComponentFixture<unknown>, selector: string): boolean =>
  (fixture.nativeElement as HTMLElement).querySelector(selector) !== null;
