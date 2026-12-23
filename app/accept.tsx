import './legal.css'
import {revision} from './legal-info'
export function Accept({rev}:{rev:number}){
 return <div className="legalCheck">
 <input type="hidden" name="revision" value={revision(rev)}/>
 <label><input type="checkbox" name="accepted" required value="yes"/><span>Принимаю <a href="/legal/terms" target="_blank" rel="noopener">пользовательское соглашение</a> и <a href="/legal/rules" target="_blank" rel="noopener">правила использования материалов</a>.</span></label>
 <div>Как мы используем данные, описано в <a href="/legal/privacy" target="_blank" rel="noopener">политике конфиденциальности</a>. Не указывайте данные детей.</div>
 </div>
}