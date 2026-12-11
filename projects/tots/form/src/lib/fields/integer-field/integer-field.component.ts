import { Component, ChangeDetectionStrategy } from '@angular/core';
import { TotsBaseFieldComponent } from '../tots-base-field.component';

@Component({
  selector: 'tots-integer-field',
  templateUrl: './integer-field.component.html',
  styleUrls: ['./integer-field.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class IntegerFieldComponent extends TotsBaseFieldComponent {
  getCaption() {
    if(this.field.extra && this.field.extra.caption){ return this.field.extra.caption; }
    return '';
  }
}
