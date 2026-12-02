import { Component } from 'react';

// Paylaşım paneli yüklenemezse sessizce hiçbir şey göstermez.
export default class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}
