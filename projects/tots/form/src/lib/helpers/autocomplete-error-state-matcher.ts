import { AbstractControl, FormGroupDirective, NgForm } from '@angular/forms';
import { ErrorStateMatcher } from '@angular/material/core';

/**
 * The autocomplete shows a query input that is not part of the form.
 * This matcher marks that input as invalid when the real control of the field is invalid.
 */
export class TotsAutocompleteErrorStateMatcher implements ErrorStateMatcher {

  constructor(private readonly controlKey: string) { }

  isErrorState(control: AbstractControl | null, form: FormGroupDirective | NgForm | null): boolean {
    return !!control?.touched && !!form?.form.get(this.controlKey)?.invalid;
  }
}
