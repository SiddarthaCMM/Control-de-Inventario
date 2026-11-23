import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { OnboardingPage } from './onboarding.page';
import { OnboardingPageRoutingModule } from './onboarding-routing.module';

@NgModule({
  imports: [CommonModule, ReactiveFormsModule, IonicModule, OnboardingPageRoutingModule],
  declarations: [OnboardingPage],
})
export class OnboardingPageModule {}