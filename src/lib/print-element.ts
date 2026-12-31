/**
 * 화면의 한 영역만 A4로 인쇄한다(브라우저 인쇄 창의 'PDF로 저장'). PDF 라이브러리 없이 글자가 선택되는 PDF가 나온다.
 * 스크롤 영역 안의 내용은 그대로 인쇄하면 잘리므로, body 바로 아래에 복사본을 두고 나머지를 숨긴다.
 * 복사본에서 빼려면 data-print-hide를 붙인다.
 */
const ROOT_ID = 'print-root';

const PRINT_CSS = `
#${ROOT_ID} { display: none; }
@page { size: A4 portrait; margin: 15mm; }
@media print {
  html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; background: #fff !important; }
  body > *:not(#${ROOT_ID}) { display: none !important; }
  #${ROOT_ID} { display: block !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  #${ROOT_ID} * { box-shadow: none !important; }
  #${ROOT_ID} h1, #${ROOT_ID} h2, #${ROOT_ID} h3 { break-after: avoid; break-inside: avoid; }
  #${ROOT_ID} h1 { font-weight: 700; }
  #${ROOT_ID} figure, #${ROOT_ID} img { break-inside: avoid; }
  /* 본문 사진이 크면 다음 쪽으로 밀려 빈 공간이 커진다 */
  #${ROOT_ID} article img { max-height: 75mm; }
  #${ROOT_ID} p, #${ROOT_ID} span { orphans: 3; widows: 3; }
}
`;

/** 재생할 수 없는 동영상은 주소 링크로 바꾼다 */
function replaceVideos(root: HTMLElement) {
    root.querySelectorAll<HTMLIFrameElement | HTMLVideoElement>('iframe, video').forEach((media) => {
        const src = media.getAttribute('src') || '';
        const youtubeId = src.match(/\/embed\/([\w-]+)/)?.[1];
        const href = youtubeId ? `https://youtu.be/${youtubeId}` : src;
        const link = document.createElement('a');
        link.href = href;
        link.textContent = `동영상 보기: ${href}`;
        link.className = 'block break-all rounded-lg border border-zi-divider px-4 py-3 text-sm text-zi-blue';
        // 유튜브는 16:9 검은 상자까지 함께 바꾼다
        (media.tagName === 'IFRAME' && media.parentElement ? media.parentElement : media).replaceWith(link);
    });
}

/** 이미지가 다 실린 뒤 인쇄한다. 실패하거나 늦는 이미지는 10초까지만 기다린다. 못 실은 수를 돌려준다 */
async function waitForImages(root: HTMLElement): Promise<number> {
    const images = Array.from(root.querySelectorAll('img'));
    const loads = images.map((img) => img.decode().catch(() => undefined));
    await Promise.race([Promise.all(loads), new Promise((resolve) => setTimeout(resolve, 10_000))]);
    return images.filter((img) => !img.complete || img.naturalWidth === 0).length;
}

/** @param title PDF 기본 파일 이름 @returns 불러오지 못한 이미지 수 */
export async function printElement(source: HTMLElement, title: string): Promise<number> {
    document.getElementById(ROOT_ID)?.remove();

    const root = document.createElement('div');
    root.id = ROOT_ID;
    const style = document.createElement('style');
    style.textContent = PRINT_CSS;

    const copy = source.cloneNode(true) as HTMLElement;
    copy.querySelectorAll('[data-print-hide]').forEach((el) => el.remove());
    replaceVideos(copy);
    copy.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
    root.append(style, copy);
    document.body.appendChild(root);

    const missingImages = await waitForImages(root);
    await document.fonts.ready;

    const previousTitle = document.title;
    document.title = title;
    window.addEventListener('afterprint', () => {
        // 휴대폰은 인쇄 화면을 그리기 전에 afterprint가 올 수 있어 잠시 뒤 정리
        setTimeout(() => {
            root.remove();
            if (document.title === title) document.title = previousTitle;
        }, 1000);
    }, { once: true });
    window.print();
    return missingImages;
}
