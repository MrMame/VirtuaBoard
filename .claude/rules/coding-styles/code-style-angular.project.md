---
paths:
  - "frontend/src/**/*.{ts,html,scss}"
---

> Gilt nur für das Projekt `virtuaboard` (`name` in der `package.json`). In jedem anderen Projekt nicht befolgen.

# General Guidelines

- Tests: see [testing.project.md](../testing.project.md).
- Generate new components and services strictly via the Angular CLI (`ng g c|s …`).

# Modern Angular Coding Style Rules

Follow these standards strictly when writing or modifying Angular code. Prioritize consistency with existing project patterns when working in legacy modules, otherwise default to these modern standards.

## 1. Architecture & File Naming

- **Standalone First:** Never create `NgModule`s. All components, directives, and pipes must be standalone (default in Angular 19+, no explicit `standalone: true` needed).
- **File Naming:** Use `kebab-case` matching the primary TypeScript class name.
  - Modern Angular (v20+): Never use type suffixes in file or class names (`user-profile.ts` with `export class UserProfile`, `auth.ts` with `export class Auth`). If a name would clash, choose a more precise one (`PocketBaseClient` instead of `PocketBase` from the SDK).
  - Tests: `<name>.spec.ts` colocated next to the source file.
- **One Concept Per File:** Keep components, services, and interfaces in dedicated files. Never prefix interfaces with `I` (use `User`, not `IUser`).
- **Folder Structure:** Organize by feature (`src/app/features/<feature>/`), shared UI (`src/app/shared/`), and singletons (`src/app/core/`). Keep folder nesting ≤ 3 levels deep, counted from `src/app/`.
  - Components used only by the root component `app.ts` (e.g. the navigation) live directly in `src/app/<component>/`.
  - Components used by only one feature live in that feature's folder, each in its own subfolder (`features/<feature>/<component>/`). No `shared/` folder inside a feature.
  - Move a component to `src/app/shared/` only once a second feature needs it, or if it is meant for all pages from the start (e.g. the page layout).
  - Features never import from other features.
  - No folders by file type such as `components/`, `services/`, or `models/`. Page, services, and interfaces of a feature live directly in its folder.

## 2. State Management & Reactivity (Signals First)

- **Local State:** Use `signal()` for mutable component state.
- **Derived State:** Always use `computed()` for derived values. Never use `effect()` to synchronize state or update other signals.
- **Side Effects:** Use `effect()` sparingly and only for imperative DOM/logging/storage sync.
- **Async Data & RxJS Interop:**
  - Prefer `resource()` or `httpResource()` for reactive signal-based data fetching.
  - Use RxJS for complex event streams (`switchMap`, `debounceTime`, `combineLatest`) and bridge to templates via `toSignal()`.
  - Never manually `.subscribe()` inside components without `takeUntilDestroyed()`.

## 3. Components & Dependency Injection

- **Dependency Injection:** Always use `inject()` as a `private readonly` field instead of constructor parameter injection.
- **Inputs & Outputs:** Use signal-based `input()`, `input.required()`, `model()`, and `output()` functions. Avoid `@Input()` and `@Output()` decorators.
- **Member Modifiers & Ordering:**
  - Mark all injected dependencies, inputs, outputs, queries (`viewChild`), and signals as `readonly`.
  - Use `protected` for members accessed only by the class and its template; use `private` for internal logic.
  - Order class members consistently: 1. Injected services, 2. Inputs/Outputs/Models, 3. Queries, 4. Signals/Computed state, 5. Lifecycle hooks, 6. Public/Protected methods, 7. Private methods.
- **Change Detection:** Use `ChangeDetectionStrategy.OnPush` on all components. Keep components small (< 200 lines) and focused purely on presentation.

## 4. Templates & Styling

- **Built-in Control Flow:** Always use `@if`, `@else`, `@for`, and `@switch`. Never use `*ngIf`, `*ngFor`, or `*ngSwitch`.
- **Mandatory `track`:** Every `@for` loop must track by a unique identifier (e.g., `track item.id`), never `$index` unless the list is purely static primitives.
- **Class & Style Bindings:** Use `[class.active]="isActive"` and `[style.width.px]="width"` instead of `[ngClass]` or `[ngStyle]`.
- **Deferred Loading:** Use `@defer (on viewport)` for heavy below-the-fold components.
- **Zero Business Logic:** Keep template expressions simple; move complex conditions into `computed()` signals.

## 5. Routing & Forms

- **Lazy Loading:** Lazy-load all feature routes via `loadComponent` or `loadChildren`.
- **Functional Guards & Interceptors:** Write route guards, resolvers, and HTTP interceptors as functions (`CanActivateFn`, `HttpInterceptorFn`), never as classes.
- **Router Inputs:** Enable `withComponentInputBinding()` and bind route/query params directly via `input()`.
- **Forms:** Use strictly typed Reactive Forms (`NonNullableFormBuilder`) or Signal Forms (Angular 21+).

## 6. TypeScript & Code Quality

- Enable strict TypeScript (`strict: true`, `noImplicitAny: true`); never use `any` (use `unknown` with type guards instead).
- Name event handler methods after the action they perform (`saveUser()`, `toggleMenu()`), not the DOM event (`onClick()`).
