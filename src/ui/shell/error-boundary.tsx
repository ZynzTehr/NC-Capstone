// src/ui/shell/error-boundary.tsx
import { Component, type ComponentType, type ReactNode } from 'react'

type Props = {
  /** Changes with every screen change. A change resets the boundary. */
  resetKey: number
  children: ReactNode
  Fallback: ComponentType<{ reset: () => void }>
}
type State = { failed: boolean; seen: number }

/** Catches an error thrown while a screen renders or in its effect. It writes nothing anywhere. */
export class ErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, seen: this.props.resetKey }

  static getDerivedStateFromError(): Partial<State> {
    return { failed: true }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    return props.resetKey === state.seen ? null : { failed: false, seen: props.resetKey }
  }

  reset = (): void => {
    this.setState({ failed: false })
  }

  override render(): ReactNode {
    const { Fallback, children } = this.props
    return this.state.failed ? <Fallback reset={this.reset} /> : children
  }
}
