import { configureFormTesting, fieldOf, renderForm } from '../../../testing/form-testing';
import { PasswordFieldComponent } from './password-field.component';

describe('PasswordFieldComponent', () => {
  beforeEach(configureFormTesting);

  it('should create', () => {
    const fixture = renderForm([{ key: 'password', component: PasswordFieldComponent, label: 'Password' }]);

    expect(fieldOf(fixture, PasswordFieldComponent)).toBeTruthy();
  });
});
