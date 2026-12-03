/** Starts the trip page: loads the styles and shows the app (Trip, Costs, Settle up) in the #app element. */

import { render } from 'preact';
import { App } from './App';
import './styles.css';

render(<App />, document.getElementById('app')!);
