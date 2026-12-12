import { render } from 'preact';
import { App } from './ui/App';
import './ui/style.css';
import './ui/tokens.css';
import './ui/silver.css'; /* DEC-107 실버 수집 카드: 맨 마지막에 덮음 */

render(<App />, document.getElementById('app')!);
