import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { TotsActionForm } from 'projects/tots/form/src/lib/entities/tots-action-form';
import { TotsModalConfig } from 'projects/tots/form/src/lib/entities/tots-modal-config';
import { TotsAutocompleteStaticField, TotsFieldForm, TotsFormModalService } from 'projects/tots/form/src/public-api';
import { TotsUsersSelectorMenuConfig } from 'projects/tots/users-selector-menu/src/lib/entities/tots-users-selector-menu-config';
import { delay, map, Observable, of, tap } from 'rxjs';
import { UserService } from '../../services/user.service';
import moment from 'moment';
import { TotsFormApiService, TotsFormModalApiConfig } from 'projects/tots/form-api/src/public-api';

/** Mention Style */
import { TotsMonacoEditorField } from 'projects/tots/monaco-editor-field-form/src/public-api';
import { TotsStringField } from 'projects/tots/form/src/lib/field-factories/tots-string-field';
import { ValidatorEmail, ValidatorMax, ValidatorMin, ValidatorRequired, ValidatorRequiredTrue } from '../../helpers/tots-validators';
import { TotsSelectField } from 'projects/tots/form/src/lib/field-factories/tots-select-field';
import { TotsAvatarPhotoField } from 'projects/tots/form/src/lib/field-factories/tots-avatar-photo-field';
import { TotsFilesListField } from 'projects/tots/form/src/lib/field-factories/tots-files-list-field';
import { TotsButtonToggleField } from 'projects/tots/form/src/lib/field-factories/tots-button-toggle-field';
import { TotsOneFileField } from 'projects/tots/form/src/lib/field-factories/tots-one-file-field';
import { TotsTextareaField } from 'projects/tots/form/src/lib/field-factories/tots-textarea-field';
import { TotsIntegerField } from 'projects/tots/form/src/lib/field-factories/tots-integer-field';
import { TotsAutocompleteObsField } from 'projects/tots/form/src/lib/field-factories/tots-autocomplete-obs-field';
import { TotsAutocompleteListField } from 'projects/tots/form/src/lib/field-factories/tots-autocomplete-list-field';
import { TotsPhotosField } from 'projects/tots/form/src/lib/field-factories/tots-photos-field';
import { TotsHtmlField } from 'projects/tots/form/src/lib/field-factories/tots-html-field';
import { TotsSelectObsField } from 'projects/tots/form/src/lib/field-factories/tots-select-obs-field';
import { TotsToggleField } from 'projects/tots/form/src/lib/field-factories/tots-toggle-field';
import { TotsSubmitButton } from 'projects/tots/form/src/lib/field-factories/tots-submit-button';
import { TotsDatepickerField, TotsDatepickerTimeRangeField } from '@tots/date-field-form';
import { TotsQuillField } from '@tots/html-field-form';
import { TotsStringArrayField, TotsValidator } from '@tots/form';

@Component({
  selector: 'app-form-component',
  templateUrl: './form-component.component.html',
  styleUrls: ['./form-component.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class FormComponentComponent implements OnInit {

  fields = new Array<TotsFieldForm>();
  item = {
    aBoolean: true,
    user: {},
    type: 2,
    customer_id: 3,
    start_date: undefined,
    type_toggle: 2,
    datepicker_time: '1989-08-25 14:00:00',
    datepicker_time_end: '1989-08-25 18:00:00',
    extra: { param_test: '123' },
    list_names: ['Matias', 'Pedro', 'Jorge'],
    articles: {
      name: ["Artículo 1", "Artículo 2"],
      quantity: [1, 2]
    }
  };
  private options = [
    {
      id: 1,
      user: {name: "User 1", age: 20}
    },
    {
      id: 2,
      user: {name: "User 2", age: 25}
    }
  ]
  loading = false;
  configUserSelector = new TotsUsersSelectorMenuConfig();

  dateNow = moment();

  constructor(
    protected modalService: TotsFormModalService,
    protected userService: UserService,
    protected apiService: TotsFormApiService
  ) { }

  ngOnInit(): void {
    this.configForm();
    this.loadConfigUserSelector();
  }

  onActionForm(action: TotsActionForm) {
    console.log(action);
    switch (action.key) {
      case "submit" : {
        this.loading = true;
        console.log(action.item);
        setTimeout(() => {
          this.loading = false;
        }, 1000);
        break;
      }
    }
  }

  configForm() {
    this.fields = [
      this.withExtra(new TotsStringField("title", "Título", [ValidatorRequired], "Placeholder", "fill", "Este se mostrara publicamente..."), { icon: 'home' }),
      new TotsSelectField("type", [
        { id: 1, name: 'Tipo 1'},
        { id: 2, name: 'Tipo 2'},
        { id: 3, name: 'Tipo 3'},
      ], "id", "name", "Tipo"),
      new TotsAvatarPhotoField("avatar", () => { return of({ url: 'https://storage.googleapis.com/tots-send-public/Frame%2028.png' })}, "Subir imagen", "Eliminar imagen", undefined, "Avatar" ),
      new TotsDatepickerField("start_date", moment(), undefined, "Start date"),
      this.withExtra(new TotsFilesListField("attachments", ()=> { return of({ filename: 'test_file.png', url: 'https://storage.googleapis.com/tots-send-public/Frame%2028.png' }) }, "+ Add new file", "filename", "Attachments" ), { text_extra_when_empty: 'Podés adjuntar más de un archivo' }),
      new TotsButtonToggleField("type_toggle", [
        { id: 1, title: 'Tipo 1'},
        { id: 2, title: 'Tipo 2'},
        { id: 3, title: 'Tipo 3'},
      ], "Tipo", [ValidatorRequired]),
      new TotsOneFileField("file_one", ()=> { return of({ filename: 'test_file.png', url: 'https://storage.googleapis.com/tots-send-public/Frame%2028.png' }) }, "filename", "Upload File", ),
      new TotsTextareaField("caption", "Caption"),
      new TotsIntegerField("integer", "Integer number", [ValidatorMin, ValidatorMax]),
      new TotsAutocompleteObsField("customer_id", this.customerAutocompleteObsProcessed.bind(this), "id", "title", "Customer"),
      new TotsAutocompleteListField("customers", this.customerAutocompleteObsProcessed.bind(this), "id", "title", "Select customer", "photo", "https://storage.googleapis.com/tots-send-public/Frame%2028.png"),
      new TotsPhotosField("photos", ()=> { return of({ filename: 'test_file.png', url: 'https://storage.googleapis.com/tots-send-public/Frame%2028.png' }) }, "url", "Upload photo"),
      new TotsDatepickerTimeRangeField("datepicker_time_range", "datepicker_time_start", "datepicker_time_end", "Start time", "End time"),
      new TotsHtmlField("html", "<hr><hr><hr>"),
      new TotsQuillField("quill_editor", ()=> {
        return of({ filename: 'test_file.png', url: 'https://storage.googleapis.com/tots-send-public/Frame%2028.png' }).pipe(map(res => res.url))
      }, 80, "Html Editor"),
      new TotsMonacoEditorField("monaco_editor", "mysql", ()=> {
        return [
          {
            label: 'Ejemplo1',
            kind: (<any>window).monaco.languages.CompletionItemKind.Method,
            insertText: '{{Ejemplo1}}',
            documentation: 'Descripción de Ejemplo1',
          },
          {
            label: 'Test2',
            kind: (<any>window).monaco.languages.CompletionItemKind.Variable,
            insertText: '{{Test2}}',
            preselect: true,
            documentation: 'Descripción de Ejemplo2',
          },
          {
            label: 'Snipper',
            kind: (<any>window).monaco.languages.CompletionItemKind.Snippet,
            insertText: '${sinpper}',
            //command: { id: 'editor.action.insertLineAfter' }
          }
        ];
      }, "Editor Monaco"),
      new TotsStringField(["extra", "param_test"], "Extra param"),
      new TotsSelectObsField("select_obs", this.customerForSelectObs.bind(this), "id", "title", "Customers select"),
      new TotsToggleField("toggle", "Toggle"),
      new TotsSubmitButton("submit", "Enviar")
    ];
  }
  configForm2() {
    this.fields = [
      new TotsStringArrayField("emails", 5, "Correo electrónico", [ValidatorRequired, ValidatorEmail]),
      new TotsSubmitButton("submit", "Enviar"),
    ];
  }

  onClickOpenModal() {
    let config = new TotsModalConfig();
    config.title = 'Modal de ejemplo';
    config.autoSave = true;
    config.item = this.item;
    config.panelClass = "test_class";
    config.fields = [
      new TotsStringField("title", "Título", [ValidatorRequired], undefined, undefined, "Esto se mostrará publicamente..."),
      new TotsSelectField("type", [
        { id: 1, title: 'Tipo 1'},
        { id: 2, title: 'Tipo 2'},
        { id: 3, title: 'Tipo 3'},
      ], "id", "title", "Tipo"),
      new TotsAutocompleteStaticField("customer_id", [
        { id: 1, title: 'Customer 1' },
        { id: 2, title: 'Customer 2' },
        { id: 3, title: 'Customer 3' },
        { id: 4, title: 'Customer 4' },
      ], "id", "title", "title", "Customer"),
      new TotsSubmitButton("submit", "Enviar")
    ];
    this.modalService.open(config)
    .pipe(tap(action => {
      if(action.key == 'submit'){
        action.modal?.componentInstance.showLoading();
      }
    }))
    .pipe(delay(2000))
    .pipe(tap(action => action.modal?.componentInstance.hideLoading()))
    .subscribe(action => {
      console.log(action)
    });
  }

  onClickOpenModalApi() {
    let config = new TotsFormModalApiConfig();
    config.title = 'General Event';
    config.autoSave = false;
    config.service = this.userService;
    config.item = {};
    config.panelClass = "test_class";
    config.fields = [
      new TotsStringField("title", "Title", [ValidatorRequired]),
      new TotsSubmitButton("submit", "CREATE", "check", "accent", "mat-stroked-button")
    ];

    this.apiService.open(config)
    .pipe(tap(action => {
      console.log(action);
    }))
    .subscribe(res => console.log('Res'));
  }

  loadConfigUserSelector() {
    this.configUserSelector.service = this.userService;
    this.configUserSelector.searchFields = ['firstname', 'lastname'];
    this.configUserSelector.identifierField = 'id';
    this.configUserSelector.firstnameField = 'firstname';
    this.configUserSelector.lastnameField = 'lastname';
    this.configUserSelector.photoField = 'photo';

    this.configUserSelector.textButton = 'Select user';
    this.configUserSelector.prependIcon = 'person';
  }

  mentionOnSelect(editor: any, item: any, insertItem: any) {
    insertItem(item)
    // necessary because quill-mention triggers changes as 'api' instead of 'user'
    editor.quillEditor.insertText(editor.quillEditor.getLength() - 1, '', 'user');
  }

  mentionSource(editor: any, searchTerm: any, renderList: any, mentionChar: any) {
    let values = [
      { id: 1, value: "Fredrik Sundqvist" },
      { id: 2, value: "Patrik Sjölin" }
    ];

    if (searchTerm.length === 0) {
      renderList(values, searchTerm);
    } else {
      const matches = [];
      for (let i = 0; i < values.length; i++)
        if (
          ~values[i].value.toLowerCase().indexOf(searchTerm.toLowerCase())
        )
          matches.push(values[i]);
      renderList(matches, searchTerm);
    }
  }

  /** Adds the options the field factories do not receive in their constructor */
  private withExtra(field: TotsFieldForm, extra: Record<string, unknown>): TotsFieldForm {
    field.extra = { ...field.extra, ...extra };
    return field;
  }

  customerAutocompleteObsProcessed(query?: string): Observable<Array<any>> {
    if(typeof query !== "string"){
      return of();
    }

    let customers = [
      { id: 1, title: 'Customer 1' },
      { id: 2, title: 'Customer 2' },
      { id: 3, title: 'Customer 3' },
      { id: 4, title: 'Customer 4' },
    ];

    if(query == undefined||query == ''){
      return of(customers);
    }

    return of(customers.filter(c => c.title.toLowerCase().includes(query.toLowerCase())));
  }

  customerForSelectObs(): Observable<Array<any>> {
    let customers = [
      { id: 1, title: 'Customer 1' },
      { id: 2, title: 'Customer 2' },
      { id: 3, title: 'Customer 3' },
      { id: 4, title: 'Customer 4' },
    ];

    return of(customers);
  }

  onChangeDate(value: any) {
    console.log(value);
  }
}
