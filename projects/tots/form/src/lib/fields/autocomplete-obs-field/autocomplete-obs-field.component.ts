import { ChangeDetectorRef, Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { catchError, finalize, Observable, of, startWith, Subject, switchMap, takeUntil, tap, timer } from 'rxjs';
import { TotsAutocompleteErrorStateMatcher } from '../../helpers/autocomplete-error-state-matcher';
import { TotsBaseFieldComponent } from '../tots-base-field.component';

const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'tots-autocomplete-obs-field',
  templateUrl: './autocomplete-obs-field.component.html',
  styleUrls: ['./autocomplete-obs-field.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AutocompleteObsFieldComponent extends TotsBaseFieldComponent implements OnInit, OnDestroy {

  filteredOptions: Array<any> = [];
  inputQuery = new FormControl<string>('');
  isLoading = false;

  isFirstLoad = true;

  protected autocompleteErrorStateMatcher!: TotsAutocompleteErrorStateMatcher;

  private destroy$ = new Subject<void>();
  /** Searches finish outside of any change detection, the view has to be told */
  private changeDetector = inject(ChangeDetectorRef);

  override ngOnInit(): void {
    super.ngOnInit();
    this.setupErrorStateMatcher();
    this.loadQueryConfig();
    this.loadInputConfig();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadInputConfig() {
    if (this.field.validators?.includes(Validators.required)) {
      this.inputQuery.addValidators(Validators.required);
    }

    this.input.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(value => {
      if(this.inputQuery.value != ''&&this.inputQuery.value != undefined){
        return;
      }
      if(this.isFirstLoad == false){
        return;
      }

      this.inputQuery.setValue(this.getItem(value));

      this.isFirstLoad = false;
    });
  }

  loadQueryConfig() {
    let obs: (query?: string) => Observable<Array<any>> = this.field.extra.obs;
    this.inputQuery.valueChanges.pipe(
      tap(value => {
        this.isLoading = false;
        this.filteredOptions = [];
        // Text typed by the user is not a selection, the previous one is dropped
        if(typeof value === "string"){
          this.input.reset();
        }
        this.changeDetector.markForCheck();
      }),
      startWith(''),
      // Every change cancels the search in progress, so an old answer never shows up over a newer query
      switchMap(value => timer(SEARCH_DEBOUNCE_MS).pipe(switchMap(() => this.search(obs, value)))),
      takeUntil(this.destroy$),
    ).subscribe(result => {
      this.filteredOptions = result;
      this.changeDetector.markForCheck();
    });
  }

  selectedOption(event: MatAutocompleteSelectedEvent) {
    if(this.field.extra.need_full_object === true){
      this.input.setValue(event.option.value);
      return;
    }

    this.input.setValue(event.option.value[this.field.extra.selected_key]);
  }

  getItem(itemIdentifier: any): any {
    if(this.field.extra.first_query != undefined){
      return this.field.extra.first_query;
    }

    if(this.field.extra.options == undefined){
      return;
    }

    let options: Array<any> = this.field.extra.options;
    return options.find(i => i[this.field.extra.selected_key] == itemIdentifier);
  }

  get isWithLoader(): boolean {
    return this.field.extra?.show_loader ?? true;
  }

  displayOption(item: any): string {
    if(item == undefined){
      return '';
    }
    return item[this.field.extra.display_key];
  }

  customHasError(): boolean {
    return this.input.invalid && (this.inputQuery.dirty || this.inputQuery.touched);
  }

  getCaption() {
    if(this.field.extra && this.field.extra.caption){ return this.field.extra.caption; }
    return '';
  }

  cleanInputQuery() {
    this.inputQuery.setValue('');
  }

  onClickClear() {
    this.inputQuery.setValue('');
    this.input.setValue(null);
  }

  /** An option picked from the list is written into the query as an object: there is nothing to search */
  private search(obs: (query?: string) => Observable<Array<any>>, value: string | null): Observable<Array<any>> {
    if(value && typeof value !== 'string'){
      return of([]);
    }

    this.isLoading = true;
    this.changeDetector.markForCheck();
    return obs(value ?? '').pipe(
      catchError(() => of([])),
      finalize(() => {
        this.isLoading = false;
        this.changeDetector.markForCheck();
      }),
    );
  }

  private setupErrorStateMatcher() {
    const controlKey = Array.isArray(this.field.key) ? this.field.key.join('_') : this.field.key;
    this.autocompleteErrorStateMatcher = new TotsAutocompleteErrorStateMatcher(controlKey);
  }
}
