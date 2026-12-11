import { ComponentFixture, fakeAsync, flush, tick } from '@angular/core/testing';
import { Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Observable, Subject, of, throwError } from 'rxjs';

import { configureFormTesting, exists, fieldOf, renderForm, textOf } from '../../../testing/form-testing';
import { TotsFormComponent } from '../../components/tots-form/tots-form.component';
import { TotsFieldForm } from '../../entities/tots-field-form';
import { AutocompleteListFieldComponent } from './autocomplete-list-field.component';

const DEBOUNCE = 300;
const JOHN = { id: 1, name: 'John' };
const MARY = { id: 2, name: 'Mary' };

describe('AutocompleteListFieldComponent', () => {
  let search: jasmine.Spy<(query?: string) => Observable<Array<unknown>>>;
  let fixture: ComponentFixture<TotsFormComponent>;
  let field: AutocompleteListFieldComponent;

  const buildField = (extra: Record<string, unknown> = {}, required = false): TotsFieldForm => ({
    key: 'members',
    component: AutocompleteListFieldComponent,
    label: 'Members',
    validators: required ? [Validators.required] : undefined,
    errors: required ? [{ name: 'required', message: 'Pick at least one member' }] : undefined,
    extra: { obs: search, selected_key: 'id', display_key: 'name', is_show_photo: false, ...extra },
  });

  const render = (fieldConfig: TotsFieldForm): void => {
    fixture = renderForm([fieldConfig]);
    field = fieldOf(fixture, AutocompleteListFieldComponent);
  };

  /** Material writes the option into the query before telling the field which one was picked */
  const pick = (option: unknown): void => {
    field.inputQuery.setValue(option as string);
    field.selectedOption({ option: { value: option } } as MatAutocompleteSelectedEvent);
  };

  beforeEach(async () => {
    await configureFormTesting();
    search = jasmine.createSpy('obs').and.callFake(() => of([JOHN, MARY]));
  });

  it('should create with an empty list as value', fakeAsync(() => {
    render(buildField());

    expect(field).toBeTruthy();
    expect(field.input.value).toEqual([]);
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

  it('adds the picked option to the value only once', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);

    pick(JOHN);
    pick(JOHN);

    expect(field.input.value).toEqual([JOHN]);
    expect(field.inputQuery.value).toBe('');
    flush();
  }));

  it('leaves the options that are already selected out of the results', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);

    pick(JOHN);
    tick(DEBOUNCE);

    expect(field.filteredOptions).toEqual([MARY]);
    flush();
  }));

  it('searches only once after an option is picked from a typed query', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    field.inputQuery.setValue('jo');
    tick(DEBOUNCE);
    search.calls.reset();

    pick(JOHN);
    tick(DEBOUNCE);

    expect(search).toHaveBeenCalledOnceWith('');
    flush();
  }));

  it('offers an option again after it is removed from the list', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    pick(JOHN);
    tick(DEBOUNCE);

    field.onClickRemove(JOHN);

    expect(field.filteredOptions).toEqual([JOHN, MARY]);
    flush();
  }));

  it('searches again when the empty input gets the focus', fakeAsync(() => {
    render(buildField());
    tick(DEBOUNCE);
    search.calls.reset();

    field.onInputFocus();

    expect(search).toHaveBeenCalledOnceWith('');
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

  it('requires the query of a required field only while nothing is selected', fakeAsync(() => {
    render(buildField({}, true));
    tick(DEBOUNCE);

    expect(field.inputQuery.invalid).toBeTrue();

    pick(JOHN);

    expect(field.inputQuery.valid).toBeTrue();

    field.onClickRemove(JOHN);

    expect(field.inputQuery.invalid).toBeTrue();
    flush();
  }));

  it('shows the validation message of a required field once the user left it empty', fakeAsync(() => {
    render(buildField({}, true));
    tick(DEBOUNCE);

    field.inputQuery.markAsTouched();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(textOf(fixture, 'mat-error')).toBe('Pick at least one member');
    flush();
  }));

  it('does not show the validation message while an item is selected', fakeAsync(() => {
    render(buildField({}, true));
    tick(DEBOUNCE);
    pick(JOHN);

    field.inputQuery.markAsTouched();
    fixture.detectChanges();
    fixture.detectChanges();

    expect(exists(fixture, 'mat-error')).toBeFalse();
    flush();
  }));

  it('starts the query with the first query of the field', fakeAsync(() => {
    render(buildField({ first_query: 'jo' }));

    tick(DEBOUNCE);

    expect(field.inputQuery.value).toBe('jo');
    expect(search).toHaveBeenCalledOnceWith('jo');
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
