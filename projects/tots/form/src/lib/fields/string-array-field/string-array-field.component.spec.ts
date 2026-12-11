import { configureFormTesting, fieldOf, renderForm } from '../../../testing/form-testing';
import { StringArrayFieldComponent } from './string-array-field.component';

describe('StringArrayFieldComponent', () => {
  beforeEach(configureFormTesting);

  it('should create', () => {
    const fixture = renderForm([{ key: 'tags', component: StringArrayFieldComponent, label: 'Tags' }]);

    expect(fieldOf(fixture, StringArrayFieldComponent)).toBeTruthy();
  });
});
