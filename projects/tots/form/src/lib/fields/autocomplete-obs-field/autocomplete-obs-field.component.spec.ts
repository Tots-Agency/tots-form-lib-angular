import { ComponentFixture, fakeAsync, flush, tick } from '@angular/core/testing';
import { Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Observable, Subject, of, throwError } from 'rxjs';

import { configureFormTesting, exists, fieldOf, renderForm, textOf } from '../../../testing/form-testing';
import { TotsFormComponent } from '../../components/tots-form/tots-form.component';
import { TotsFieldForm } from '../../entities/tots-field-form';
import { AutocompleteObsFieldComponent } from './autocomplete-obs-field.component';

const DEBOUNCE = 300;
const JOHN = { id: 1, name: 'John' };
const MARY = { id: 2, name: 'Mary' };

describe('AutocompleteObsFieldComponent', () => {
  let search: jasmine.Spy<(query?: string) => Observable<Array<unknown>>>;
  let fixture: ComponentFixture<TotsFormComponent>;
  let field: AutocompleteObsFieldComponent;

  const buildField = (extra: Record<string, unknown> = {}, required = false): TotsFieldForm => ({
    key: 'user_id',
    component: AutocompleteObsFieldComponent,
    label: 'User',
    validators: required ? [Validators.required] : undefined,
    errors: required ? [{ name: 'required', message: 'You must pick a user' }] : undefined,
    extra: { obs: search, selected_key: 'id', display_key: 'name', ...extra },
  });

  const render = (fieldConfig: TotsFieldForm): void => {
    fixture = renderForm([fieldConfig]);
    field = fieldOf(fixture, AutocompleteObsFieldComponent);
  };

  const pick = (option: unknown): void => {
    field.inputQuery.setValue(option as string);
    field.selectedOption({ option: { value: option } } as MatAutocompleteSelectedEvent);
  };

  beforeEach(async () => {
    await configureFormTesting();
    search = jasmine.createSpy('obs').and.returnValue(of([JOHN, MARY]));
  });

  it('should create', fakeAsync(() => {
    render(buildField());

    expect(field).toBeTruthy();
    flush();
  }));

  it('searches with an empty query when the field starts', fakeAsync(() => {
    render(buildField());

    tick(DEBOUNCE);

    expect(search).toHaveBeenCalledOnceWith('');
    expect(field.filteredOptions).toEqual([JOHN, MARY]);
    flush();
  }));

  it('waits for the user to stop typing before searching', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    search.calls.reset();

    field.inputQuery.setValue('jo');
    tick(DEBOUNCE - 100);
    field.inputQuery.setValue('john');
    tick(DEBOUNCE - 1);

    expect(search).not.toHaveBeenCalled();

    tick(1);

    expect(search).toHaveBeenCalledOnceWith('john');
    flush();
  }));

  it('ignores the answer of a search when the user has typed something else', fakeAsync(() => {
    const slow = new Subject<Array<unknown>>();
    render(buildField());
    tick(DEBOUNCE);
    search.and.returnValue(slow);
    field.inputQuery.setValue('jo');
    tick(DEBOUNCE);

    field.inputQuery.setValue('joh');
    slow.next([JOHN]);

    expect(field.filteredOptions).toEqual([]);
    flush();
  }));

  it('searches again when the user deletes what was just typed', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    search.calls.reset();

    field.inputQuery.setValue('jo');
    field.inputQuery.setValue('');
    tick(DEBOUNCE);

    expect(search).toHaveBeenCalledOnceWith('');
    expect(field.filteredOptions).toEqual([JOHN, MARY]);
    flush();
  }));

  it('shows a spinner while the search is running', fakeAsync(() => {
    const pending = new Subject<Array<unknown>>();
    search.and.returnValue(pending);
    render(buildField());

    tick(DEBOUNCE);
    fixture.detectChanges();

    expect(exists(fixture, 'mat-spinner')).toBeTrue();

    pending.next([JOHN]);
    pending.complete();
    fixture.detectChanges();

    expect(exists(fixture, 'mat-spinner')).toBeFalse();
    flush();
  }));

  it('does not show the spinner when the field turns the loader off', fakeAsync(() => {
    search.and.returnValue(new Subject<Array<unknown>>());
    render(buildField({ show_loader: false }));

    tick(DEBOUNCE);
    fixture.detectChanges();

    expect(field.isLoading).toBeTrue();
    expect(exists(fixture, 'mat-spinner')).toBeFalse();
    flush();
  }));

  it('keeps the list empty and stops loading when the search fails', fakeAsync(() => {
    search.and.returnValue(throwError(() => new Error('Network down')));
    render(buildField());

    tick(DEBOUNCE);

    expect(field.filteredOptions).toEqual([]);
    expect(field.isLoading).toBeFalse();

    search.and.returnValue(of([MARY]));
    field.inputQuery.setValue('ma');
    tick(DEBOUNCE);

    expect(field.filteredOptions).toEqual([MARY]);
    flush();
  }));

  it('stores the selected key of the picked option', fakeAsync(() => {
    render(buildField());

    pick(JOHN);

    expect(field.input.value).toBe(JOHN.id);
    flush();
  }));

  it('stores the whole option when the field asks for the full object', fakeAsync(() => {
    render(buildField({ need_full_object: true }));

    pick(MARY);

    expect(field.input.value).toBe(MARY);
    flush();
  }));

  it('forgets the picked option as soon as the user types again', fakeAsync(() => {
    render(buildField());
    pick(JOHN);

    field.inputQuery.setValue('ma');

    expect(field.input.value).toBeNull();
    flush();
  }));

  it('keeps the default value of the field when it starts', fakeAsync(() => {
    render(buildField({ default_value: JOHN.id }));

    tick(DEBOUNCE);

    expect(field.input.value).toBe(JOHN.id);
    flush();
  }));

  it('clears the query and the value with the clear button', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    pick(JOHN);
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label="Clear"]')!.click();

    expect(field.inputQuery.value).toBeFalsy();
    expect(field.input.value).toBeNull();
    flush();
  }));

  it('shows the validation message of a required field once the user left it empty', fakeAsync(() => {
    render(buildField({}, true));
    tick(DEBOUNCE);

    field.inputQuery.markAsTouched();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(textOf(fixture, 'mat-error')).toBe('You must pick a user');
    flush();
  }));

  it('does not show the validation message before the user touches the field', fakeAsync(() => {
    render(buildField({}, true));
    tick(DEBOUNCE);
    fixture.detectChanges();

    expect(exists(fixture, 'mat-error')).toBeFalse();
    flush();
  }));

  it('stops searching once the field is destroyed', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    search.calls.reset();

    field.inputQuery.setValue('jo');
    fixture.destroy();
    tick(DEBOUNCE);

    expect(search).not.toHaveBeenCalled();
    flush();
  }));
});
