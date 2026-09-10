// Vitest setup for this library's specs.
//
// The APP's tests run through `@angular/build:unit-test`, which initialises
// the Angular test environment (and AOT-compiles components) for free. This
// library runs bare `vitest run` (project.json's `test` target), so TestBed
// throws "Need to call TestBed.initTestEnvironment() first" the moment a spec
// renders a component. Initialising it once here, rather than in each spec,
// keeps that a property of the project instead of a line every future
// component spec has to remember.
//
// `@angular/compiler` must be loaded before any component is compiled: without
// the AOT step the app's builder performs, templates are compiled JIT at run
// time. Every component in this library declares an inline `template`, which
// JIT handles; a `templateUrl` would not resolve here.
import '@angular/compiler';
import { getTestBed } from '@angular/core/testing';
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing';

getTestBed().initTestEnvironment(BrowserTestingModule, platformBrowserTesting());
