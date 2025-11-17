import { Component } from '@angular/core';
import { StaticTextInputComponent } from "../input/static-text-input/static-text-input.component";

@Component({
  selector: 'app-sidebar',
  imports: [StaticTextInputComponent],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent {

}
