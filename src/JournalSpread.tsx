import { useS, Journal } from './store'
import { d2j, dnOfIso, MONTHS, WEEKDAYS, fa, faDate, weekdayIdx } from './jalali'
import { QuickChips } from './ui'
import { blip } from './sound'
import { moonPhase } from './moonbrain'
import Sketch from './Sketch'
import { Sprig, MoonStars, Tape, Ribbon, Stars } from './ScrapDeco'

const PROMPTS = [
  'امروز چه چیزی باعث شد لبخند بزنم؟',
  'یک چیز کوچک که امروز خوب پیش رفت…',
  'اگر امروز یک رنگ داشت، چه رنگی بود؟',
  'چه کسی امروز دلم را گرم کرد؟',
  'از خودم چه چیزی یاد گرفتم؟',
  'فردا فقط یک کار مهم: …',
  'چه چیزی را رها کنم تا سبک‌تر شوم؟',
  'یک خاطرهٔ قشنگ از امروز…',
  'امروز به چه چیزی افتخار می‌کنم؟',
  'شبیه‌ترین جمله به حال امروزم…',
  'چه رؤیایی امروز یک قدم نزدیک‌تر شد؟',
  'برای چه چیزی سپاس‌گزارم؟',
  'چه عطر یا صدایی امروز یادم می‌ماند؟',
  'نامه‌ای کوتاه به خودِ فردا…',
]
const MOODS = ['😊', '🥰', '😌', '😐', '😔', '😢', '😡', '🤩']
const MOOD_AURA: Record<string, { label: string; glow: string }> = {
  '😊': { label: 'شاد و روشن', glow: 'rgba(255, 224, 150, 0.45)' },
  '🥰': { label: 'پر از مهر', glow: 'rgba(255, 168, 206, 0.5)' },
  '😌': { label: 'آرام و متعادل', glow: 'rgba(168, 232, 206, 0.46)' },
  '😐': { label: 'خنثی و ساکت', glow: 'rgba(205, 190, 230, 0.42)' },
  '😔': { label: 'کمی دلتنگ', glow: 'rgba(160, 185, 235, 0.45)' },
  '😢': { label: 'نیازمند نوازش', glow: 'rgba(145, 175, 235, 0.48)' },
  '😡': { label: 'پرالتهاب', glow: 'rgba(245, 150, 150, 0.44)' },
  '🤩': { label: 'درخشان و الهام‌گرفته', glow: 'rgba(255, 210, 120, 0.55)' },
}

export default function JournalSpread({
  sel,
  cur,
  upJ,
  q,
  setQ,
  setSel,
  hist,
  del,
}: {
  sel: string
  cur: Journal
  upJ: (p: object) => void
  q: string
  setQ: (s: string) => void
  setSel: (s: string) => void
  hist: Journal[]
  del: (id: string) => void
}) {
  const { s } = useS()
  void s
  const dn = dnOfIso(sel)
  const dj = d2j(dn)
  const wd = WEEKDAYS[weekdayIdx(dn)]
  const ph = moonPhase()
  const pr = PROMPTS[dn % PROMPTS.length]
  const words = (cur.text.trim().match(/\S+/g) || []).length
  const winCount = cur.wins.filter(Boolean).length
  const aura = cur.mood ? MOOD_AURA[cur.mood] : undefined
  const completion = Math.min(
    100,
    Math.round(
      ((cur.mood ? 1 : 0) +
        (cur.gratitude.trim() ? 1 : 0) +
        (winCount > 0 ? 1 : 0) +
        (cur.text.trim() ? 1 : 0) +
        (cur.memory.trim() ? 1 : 0)) *
        20
    )
  )

  const setWin = (i: number, v: string) => {
    const w = [...cur.wins]
    while (w.length < 3) w.push('')
    w[i] = v
    upJ({ wins: w })
  }

  return (
    <div className="jp-enhanced">
      <div className="art-hero jp-hero">
        <img src="art/journal.jpg" alt="میز نوشتن و ژورنال ماهتابی لونار" referrerPolicy="no-referrer" />
        <div className="art-hero-scrim" />
        <div className="art-hero-body">
          <small className="art-hero-eyebrow">✦ MOON JOURNAL &amp; SKETCHBOOK</small>
          <h2>{ph.emoji} {ph.name}</h2>
          <p>{aura ? `هالهٔ امروز: ${aura.label}` : 'یک حال‌وهوا انتخاب کن تا صفحهٔ ژورنال با هالهٔ رنگی خودش بدرخشد.'}</p>
          <div className="jp-prog-box">
            <div className="jp-prog-lbl">
              <span>تکمیل صفحهٔ امروز</span>
              <b>{fa(completion)}٪</b>
            </div>
            <div className="jp-prog">
              <i style={{ width: completion + '%' }} />
            </div>
          </div>
        </div>
      </div>

      <div className="jb jb-art">
        <div className="jb-ribbon">
          <Ribbon />
        </div>
        <div className="jb-gold" />
        <div className="jspread jflip jp-spread-lux" key={sel}>
          <section
            className="jpage jleft"
            data-mood={cur.mood || undefined}
            style={aura ? { ['--mood-glow' as string]: aura.glow } : undefined}
          >
            <div className="jp-aura-orb" aria-hidden="true" />
            <Tape c="#f7c6dc" r={-9} cls="jt1" />
            <Sprig cls="j1" />
            <MoonStars cls="j2" />
            <Stars n={8} />
            <div className="jstick">
              <div className="jtitle">
                <em>Moon Journal</em>
                <b>ژورنال روزانه من</b>
                <small>✦ SCRAPBOOK · DIARY · DREAMS ✦</small>
              </div>
              <div className="jmeta">
                <span>{wd}</span>
                <b>{faDate(sel)}</b>
              </div>
              <div className="jmood jp-mood-lux">
                {MOODS.map((e) => (
                  <button
                    key={e}
                    className={cur.mood === e ? 'on' : ''}
                    onClick={() => {
                      upJ({ mood: cur.mood === e ? '' : e })
                      blip(cur.mood === e ? 420 : 680)
                    }}
                    title={MOOD_AURA[e]?.label}
                  >
                    {e}
                  </button>
                ))}
              </div>
              <Sketch k={'jr:' + sel} />
            </div>
          </section>

          <div className="jfold" aria-hidden="true" />

          <section className="jpage jright">
            <Tape c="#c9e8d5" r={6} cls="jt2" />
            <Sprig cls="j3" a="#f2bddb" b="#c4b0ee" />
            <div className="jdateh">
              <span className="jbig">{fa(dj.jd)}</span>
              <div>
                <b>{MONTHS[dj.jm - 1]}</b>
                <small>
                  {wd} · {fa(dj.jy)}
                </small>
              </div>
              <label className="jen">
                انرژی
                <span>
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      className={cur.energy >= n ? 'on' : ''}
                      onClick={() => {
                        upJ({ energy: n })
                        blip(460 + n * 55)
                      }}
                    >
                      ●
                    </button>
                  ))}
                </span>
              </label>
            </div>

            <div className="jprompt jp-prompt-lux">
              <span>
                {ph.emoji} {pr}
              </span>
              <button
                onClick={() => {
                  upJ({ text: (cur.text ? cur.text + '\n' : '') + pr + ' ' })
                  blip(620)
                }}
              >
                ✍️ شروع
              </button>
            </div>

            <h5>
              <span className="jpill">🌿 برای چه چیزی سپاس‌گزارم؟</span>
            </h5>
            <textarea
              className="jlined"
              rows={3}
              placeholder="امروز سپاس‌گزارم برای…"
              value={cur.gratitude}
              onChange={(e) => upJ({ gratitude: e.target.value })}
            />
            <QuickChips
              opts={['خانواده', 'سلامتی', 'دوستانم', 'یک روز آرام', 'قهوه ☕', 'طبیعت', 'خودم', 'کارم']}
              onPick={(o) => {
                upJ({ gratitude: (cur.gratitude ? cur.gratitude + '، ' : '') + o })
                blip(600)
              }}
            />

            <h5>
              <span className="jpill alt">✓ دستاوردهای امروز ({fa(winCount)}/۳)</span>
            </h5>
            {[0, 1, 2].map((i) => (
              <div className={'jwin' + (cur.wins[i] ? ' jp-win-ok' : '')} key={i}>
                <button
                  className={cur.wins[i] ? 'on' : ''}
                  onClick={() => {
                    if (cur.wins[i]) setWin(i, '')
                    blip(520)
                  }}
                  aria-label="done"
                >
                  {cur.wins[i] ? '✓' : '○'}
                </button>
                <input
                  placeholder={'دستاورد ' + fa(i + 1)}
                  value={cur.wins[i] || ''}
                  onChange={(e) => setWin(i, e.target.value)}
                />
              </div>
            ))}
            <QuickChips
              opts={['کارم را تمام کردم', 'ورزش کردم', 'کتاب خواندم', 'آب کافی خوردم', 'زود بیدار شدم', 'آرام بودم']}
              onPick={(o) => {
                const w = [...cur.wins]
                while (w.length < 3) w.push('')
                const k = w.findIndex((x) => !x)
                w[k < 0 ? 2 : k] = o
                upJ({ wins: w })
                blip(700)
              }}
            />

            <h5>
              <span className="jpill grey">⛅ چالش‌ها و موانع</span>
            </h5>
            <textarea
              className="jlined"
              rows={3}
              placeholder="چه چیزی سخت بود؟"
              value={cur.hard}
              onChange={(e) => upJ({ hard: e.target.value })}
            />
            <QuickChips
              opts={['خستگی', 'کمبود وقت', 'حواس‌پرتی', 'استرس', 'بی‌انگیزگی', 'کم‌خوابی']}
              onPick={(o) => upJ({ hard: (cur.hard ? cur.hard + '، ' : '') + o })}
            />

            <h5>
              <span className="jpill">✍️ نوشتن آزاد</span>
            </h5>
            <QuickChips
              opts={['امروز …', 'حس می‌کنم …', 'یاد گرفتم …', 'دلم می‌خواهد …', 'فردا می‌خواهم …']}
              onPick={(o) => upJ({ text: (cur.text ? cur.text + '\n' : '') + o + ' ' })}
            />
            <textarea
              className="jlined big"
              rows={7}
              placeholder="هر چه دلت می‌خواهد بنویس…"
              value={cur.text}
              onChange={(e) => upJ({ text: e.target.value })}
            />

            <h5>
              <span className="jpill pink">🍰 لحظهٔ خوشمزه</span>
            </h5>
            <textarea
              className="jlined"
              rows={3}
              placeholder="یک خاطرهٔ کوچک…"
              value={cur.memory}
              onChange={(e) => upJ({ memory: e.target.value })}
            />
            <QuickChips
              opts={['😊 لحظهٔ قشنگ', '👨‍👩‍👧 با خانواده', '🍰 خوشمزه', '🌙 شب آرام', '🎬 فیلم', '🚶 پیاده‌روی']}
              onPick={(o) => {
                upJ({ memory: (cur.memory ? cur.memory + ' ' : '') + o })
                blip(660)
              }}
            />
            <small className="jwc">
              ✦ {fa(words)} کلمه · {fa(winCount)} دستاورد · ذخیرهٔ خودکار
            </small>
          </section>
        </div>
      </div>

      <div className="jhist jp-hist-lux">
        <input placeholder="🔎 جست‌وجو در ژورنال" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="jcards">
          {hist.map((j) => (
            <div className={'jcard' + (j.date === sel ? ' active' : '')} key={j.id}>
              <button
                onClick={() => {
                  setSel(j.date)
                  blip(560)
                }}
              >
                <b>
                  {j.mood || '📓'} {faDate(j.date)}
                </b>
                <small>{(j.text || j.gratitude || j.memory || j.wins.find(Boolean) || '').slice(0, 68)}</small>
              </button>
              <button className="jdel" onClick={() => del(j.id)} aria-label="delete">
                🗑
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
