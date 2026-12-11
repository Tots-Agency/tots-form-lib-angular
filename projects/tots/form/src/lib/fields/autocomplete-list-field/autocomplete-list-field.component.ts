import { ChangeDetectorRef, Component, OnDestroy, OnInit, ChangeDetectionStrategy, inject } from '@angular/core';
import { FormControl, Validators } from '@angular/forms';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { catchError, debounceTime, finalize, map, Observable, of, startWith, Subject, switchMap, takeUntil, tap } from 'rxjs';
import { TotsBaseFieldComponent } from '../tots-base-field.component';

const SEARCH_DEBOUNCE_MS = 300;

@Component({
  selector: 'lib-autocomplete-list-field',
  templateUrl: './autocomplete-list-field.component.html',
  styleUrls: ['./autocomplete-list-field.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class AutocompleteListFieldComponent extends TotsBaseFieldComponent implements OnInit, OnDestroy {

  filteredOptions: Array<any> = [];
  inputQuery = new FormControl<string>('');
  isLoading = false;

  isFirstLoad = true;

  private destroy$ = new Subject<void>();
  /** Every query to search goes through here, a new one cancels the search in progress */
  private searchSubject$ = new Subject<string>();
  /** Last query sent to search, to not repeat it when the query ends up where it was */
  private lastQuery?: string;
  private activeSearchCount = 0;
  /** Searches finish outside of any change detection, the view has to be told */
  private changeDetector = inject(ChangeDetectorRef);

  override ngOnInit(): void {
    super.ngOnInit();
    this.loadQueryConfig();
    this.loadInputConfig();
    // Default array value
    this.input.setValue([]);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    this.searchSubject$.complete();
    this.activeSearchCount = 0;
    this.isLoading = false;
  }

  loadInputConfig() {
    if (this.isRequired()) {
      this.inputQuery.addValidators(Validators.required);
    }

    this.input.valueChanges.pipe(takeUntil(this.destroy$)).subscribe(value => {
      this.updateQueryValidators(value);
      this.loadFirstQuery();
    });
  }

  loadQueryConfig() {
    let obs: (query?: string) => Observable<Array<any>> = this.field.extra.obs;

    this.searchSubject$.pipe(
      tap(() => {
        this.activeSearchCount++;
        this.isLoading = true;
        this.filteredOptions = [];
        this.changeDetector.markForCheck();
      }),
      switchMap(query => obs(query).pipe(
        map(options => this.removeSelectedOptions(options)),
        catchError(() => of([])),
        finalize(() => this.finishSearch()),
      )),
      takeUntil(this.destroy$),
    ).subscribe(result => {
      this.filteredOptions = result;
      this.changeDetector.markForCheck();
    });

    this.inputQuery.valueChanges.pipe(
      startWith(''),
      debounceTime(SEARCH_DEBOUNCE_MS),
      takeUntil(this.destroy$),
    ).subscribe(value => {
      // An option picked from the list is written into the query as an object: there is nothing to search
      const query = typeof value === 'string' || !value ? value || '' : undefined;
      if(query != undefined && query !== this.lastQuery){
        this.requestSearch(query);
      }
    });
  }

  selectedOption(event: MatAutocompleteSelectedEvent) {
    let data: Array<any> = this.input.value;
    if(this.input.value == undefined){
      data = [];
    }

    // Verify if has exist in array
    if(data.find(i => i[this.field.extra.selected_key] == event.option.value[this.field.extra.selected_key]) == undefined){
      data.push(event.option.value);
      this.input.setValue(data);
    }
    
    this.inputQuery.setValue('');
    // The picked option must leave the results, even when the query was already empty
    this.requestSearch('');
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

  displayPhoto(item: any): string {
    if(item == undefined){
      return '';
    }
    return item[this.field.extra.display_photo];
  }

  getCaption() {
    if(this.field.extra && this.field.extra.caption){ return this.field.extra.caption; }
    return '';
  }

  getPlaceholderPhoto() {
    if(this.field.extra && this.field.extra.placeholder_photo){ return this.field.extra.placeholder_photo; }
    return '';
  }

  isShowPhoto(): boolean {
    if(this.field.extra && this.field.extra.is_show_photo != undefined){ return this.field.extra.is_show_photo; }
    return true;
  }

  onClickRemove(item: any) {
    let data: Array<any> = this.input.value;
    let index = data.findIndex(i => i[this.field.extra.selected_key] == item[this.field.extra.selected_key]);
    if(index != -1){
      data.splice(index, 1);
      this.input.setValue(data);
      // The removed option can be picked again
      this.requestSearch(this.currentQuery());
    }
  }

  onImgError(event: any){
    let placeholderPhoto = this.getPlaceholderPhoto();
    if(placeholderPhoto == ''){
      return;
    }

    event.target.src = placeholderPhoto;
  }

  customHasError(): boolean {
    if(this.hasSelectedItems(this.input.value)){
      return false;
    }

    return this.input.invalid && (this.inputQuery.dirty || this.inputQuery.touched);
  }

  cleanInputQuery() {
    this.inputQuery.setValue('');
  }

  onInputFocus() {
    if(!this.inputQuery.value){
      this.requestSearch('');
    }
  }

  private requestSearch(query: string) {
    this.lastQuery = query;
    this.searchSubject$.next(query);
  }

  /** The query is only required while the list is empty */
  private updateQueryValidators(value: any) {
    if(!this.isRequired()){
      return;
    }

    this.inputQuery.setValidators(this.hasSelectedItems(value) ? [] : [Validators.required]);
    this.inputQuery.updateValueAndValidity();
  }

  /** The first value the form writes is the moment to show the query the field was configured with */
  private loadFirstQuery() {
    if(this.inputQuery.value != ''&&this.inputQuery.value != undefined){
      return;
    }
    if(this.isFirstLoad == false){
      return;
    }

    this.isFirstLoad = false;

    const firstQuery = this.field.extra.first_query;
    if(firstQuery != undefined){
      this.inputQuery.setValue(firstQuery);
    }
  }

  private removeSelectedOptions(options: Array<any>): Array<any> {
    if(!this.hasSelectedItems(this.input.value)){
      return options;
    }

    const selectedKey = this.field.extra.selected_key;
    const selectedIds: Array<any> = this.input.value.map((item: any) => item?.[selectedKey]);
    return options.filter(option => !selectedIds.includes(option?.[selectedKey]));
  }

  private finishSearch() {
    this.activeSearchCount = Math.max(this.activeSearchCount - 1, 0);
    if(this.activeSearchCount === 0){
      this.isLoading = false;
    }
    this.changeDetector.markForCheck();
  }

  private currentQuery(): string {
    return typeof this.inputQuery.value === 'string' ? this.inputQuery.value : '';
  }

  private hasSelectedItems(value: any): boolean {
    return Array.isArray(value) && value.length > 0;
  }
}
