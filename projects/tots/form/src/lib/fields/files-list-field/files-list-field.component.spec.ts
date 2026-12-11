import { of } from 'rxjs';

import { configureFormTesting, exists, fieldOf, renderForm, textOf } from '../../../testing/form-testing';
import { TotsFieldForm } from '../../entities/tots-field-form';
import { FilesListFieldComponent } from './files-list-field.component';

describe('FilesListFieldComponent', () => {
  let upload: jasmine.Spy;

  const buildField = (extra: Record<string, unknown> = {}): TotsFieldForm => ({
    key: 'attachments',
    component: FilesListFieldComponent,
    label: 'Attachments',
    extra: { service: { upload }, textAddButton: 'Add file', display_key: 'filename', ...extra },
  });

  beforeEach(async () => {
    await configureFormTesting();
    upload = jasmine.createSpy('upload').and.callFake((file: File) => of({ filename: file.name }));
  });

  it('should create', () => {
    const fixture = renderForm([buildField()]);

    expect(fieldOf(fixture, FilesListFieldComponent)).toBeTruthy();
  });

  it('shows the extra text when the field defines one', () => {
    const fixture = renderForm([buildField({ text_extra_when_empty: 'No files uploaded yet' })]);
    fixture.detectChanges();

    expect(textOf(fixture, '.extra-when-empty-files')).toBe('No files uploaded yet');
  });

  it('keeps showing the extra text once there are files, as the 15 line does', () => {
    const fixture = renderForm([buildField({ text_extra_when_empty: 'No files uploaded yet' })]);
    const field = fieldOf(fixture, FilesListFieldComponent);

    field.onChange({ files: [new File(['a'], 'a.txt')], value: '' });
    fixture.detectChanges();

    expect(textOf(fixture, '.extra-when-empty-files')).toBe('No files uploaded yet');
  });

  it('does not render the extra text block when the field defines none', () => {
    const fixture = renderForm([buildField()]);
    fixture.detectChanges();

    expect(exists(fixture, '.extra-when-empty-files')).toBeFalse();
  });

  it('uploads every selected file and adds it to the value', () => {
    const fixture = renderForm([buildField()]);
    const field = fieldOf(fixture, FilesListFieldComponent);
    const target = { files: [new File(['a'], 'a.txt'), new File(['b'], 'b.txt')], value: 'C:\\fakepath\\a.txt' };

    field.onChange(target);

    expect(upload).toHaveBeenCalledTimes(2);
    expect(field.input.value).toEqual([{ filename: 'a.txt' }, { filename: 'b.txt' }]);
  });

  it('clears the file input after reading the selection, so the same file can be selected again', () => {
    const fixture = renderForm([buildField()]);
    const field = fieldOf(fixture, FilesListFieldComponent);
    const target = { files: [new File(['a'], 'a.txt')], value: 'C:\\fakepath\\a.txt' };

    field.onChange(target);

    expect(target.value).toBe('');
  });

  it('does nothing when the selection is empty', () => {
    const fixture = renderForm([buildField()]);
    const field = fieldOf(fixture, FilesListFieldComponent);

    field.onChange({ files: [], value: '' });

    expect(upload).not.toHaveBeenCalled();
  });
});
