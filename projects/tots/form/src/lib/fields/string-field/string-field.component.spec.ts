import { configureFormTesting, exists, fieldOf, renderForm, textOf } from '../../../testing/form-testing';
import { StringFieldComponent } from './string-field.component';

describe('StringFieldComponent', () => {
  beforeEach(configureFormTesting);

  it('should create', () => {
    const fixture = renderForm([{ key: 'title', component: StringFieldComponent, label: 'Title' }]);

    expect(fieldOf(fixture, StringFieldComponent)).toBeTruthy();
  });

  it('shows the icon of the field as a prefix of the input', () => {
    const fixture = renderForm([{ key: 'title', component: StringFieldComponent, extra: { icon: 'home' } }]);
    fixture.detectChanges();

    expect(textOf(fixture, 'mat-form-field mat-icon')).toBe('home');
  });

  it('does not render a prefix icon when the field has none', () => {
    const fixture = renderForm([{ key: 'title', component: StringFieldComponent }]);
    fixture.detectChanges();

    expect(exists(fixture, 'mat-form-field mat-icon')).toBeFalse();
  });
});
