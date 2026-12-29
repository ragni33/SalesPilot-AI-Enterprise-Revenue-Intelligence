/** Maps the automatic JSX runtime to a host-provided React, used only by the embed build. */
import { createElement, Fragment } from 'react';
import type { ElementType } from 'react';
type Props = { children?: unknown; [k: string]: unknown };
export { Fragment };
/** A single child, array or not, stays in props exactly as React's own runtime passes it. */
export function jsx(type: ElementType, props: Props, key?: string) {
  return createElement(type, key === undefined ? props : { ...props, key });
}
export function jsxs(type: ElementType, { children, ...props }: Props, key?: string) {
  return createElement(type, key === undefined ? props : { ...props, key }, ...(children as []));
}
