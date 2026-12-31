// Adds players for videos that joined a YouTube playlist after the page was built.
// The page already holds the known videos, so if YouTube can't be reached nothing is lost.
interface Player { getPlaylist(): string[] | null; destroy(): void }
interface YouTube { Player: new (el: HTMLElement, options: object) => Player }
declare global { interface Window { YT?: YouTube; onYouTubeIframeAPIReady?: () => void } }

const loadApi = () => new Promise<YouTube>((done, fail) => {
  window.onYouTubeIframeAPIReady = () => done(window.YT!);
  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  script.onerror = fail;
  document.head.append(script);
});

/** Video ids in the playlist, read through a hidden player that is removed again. */
async function readPlaylist(list: string) {
  const YT = await loadApi();
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.inert = true;
  box.style.cssText = 'position:absolute;left:-9999px;top:0;width:200px;height:200px;overflow:hidden';
  const slot = box.appendChild(document.createElement('div'));
  document.body.append(box);
  return new Promise<string[]>((done) => {
    const player = new YT.Player(slot, {
      host: 'https://www.youtube-nocookie.com',
      width: 200, height: 200,
      playerVars: { listType: 'playlist', list },
      events: {
        onReady: () => {
          let tries = 0;
          const timer = setInterval(() => {
            const ids = player.getPlaylist();
            if (!ids && ++tries < 20) return;
            clearInterval(timer);
            player.destroy();
            box.remove();
            done(ids ?? []);
          }, 300);
        },
      },
    });
  });
}

/** The title on YouTube, "Topic | Series (#02)", becomes "2. Topic". */
async function readTitle(id: string) {
  const reply = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`);
  if (!reply.ok) return null; // private or removed
  const full: string = (await reply.json()).title;
  const number = Number(full.match(/\(#(\d+)\)/)?.[1] ?? Infinity);
  const topic = full.split(' | ')[0];
  return { id, number, title: Number.isFinite(number) ? `${number}. ${topic}` : topic };
}

export async function followPlaylist(grid: HTMLElement) {
  const model = grid.querySelector<HTMLElement>('.video');
  if (!model) return;
  const known = [...grid.querySelectorAll('iframe')].map((f) => f.src);
  const fresh = (await readPlaylist(grid.dataset.playlist!)).filter((id) => !known.some((src) => src.includes(id)));
  const videos = (await Promise.all(fresh.map(readTitle))).filter((v) => v !== null);
  videos.sort((a, b) => (a.number === b.number ? 0 : a.number - b.number));
  for (const v of videos) {
    const figure = model.cloneNode(true) as HTMLElement;
    const frame = figure.querySelector('iframe')!;
    frame.src = `https://www.youtube-nocookie.com/embed/${v.id}?rel=0`;
    frame.title = v.title;
    figure.querySelector('figcaption')!.textContent = v.title;
    grid.append(figure);
  }
}
