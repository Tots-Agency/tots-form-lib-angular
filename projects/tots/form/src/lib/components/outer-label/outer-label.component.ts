import { Component, Input, ChangeDetectionStrategy } from "@angular/core";

@Component({
  selector: 'tots-outer-label',
  templateUrl: './outer-label.component.html',
  styleUrls: ['./outer-label.component.scss'],
  changeDetection: ChangeDetectionStrategy.Eager,
  standalone: false
})
export class TotsOuterLabelComponent {

  @Input() isRequired? : boolean;
  @Input() label? : string;
}
