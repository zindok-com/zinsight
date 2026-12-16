/** 리포트 화면 표시용 이름 (GA4 원문 값 → 한글) */

// GA4 도시 이름(영문) → 한글. 목록에 없으면 영문 그대로
const CITY_NAME: Record<string, string> = {
    seoul: '서울',
    busan: '부산',
    incheon: '인천',
    daegu: '대구',
    daejeon: '대전',
    gwangju: '광주',
    ulsan: '울산',
    sejong: '세종',
    'sejong-si': '세종',
    anyang: '안양',
    uiwang: '의왕',
    gunpo: '군포',
    gwacheon: '과천',
    suwon: '수원',
    seongnam: '성남',
    yongin: '용인',
    goyang: '고양',
    bucheon: '부천',
    hwaseong: '화성',
    ansan: '안산',
    siheung: '시흥',
    gwangmyeong: '광명',
    pyeongtaek: '평택',
    uijeongbu: '의정부',
    namyangju: '남양주',
    gimpo: '김포',
    hanam: '하남',
    paju: '파주',
    osan: '오산',
    icheon: '이천',
    cheonan: '천안',
    cheongju: '청주',
    jeonju: '전주',
    changwon: '창원',
    pohang: '포항',
    gimhae: '김해',
    jeju: '제주',
    'jeju city': '제주',
    chuncheon: '춘천',
    wonju: '원주',
};
export const cityName = (city: string) => {
    const key = city.toLowerCase().replace(/-(si|gun|gu)$/, '').trim();
    return CITY_NAME[key] ?? city;
};

// GA4 출처 이름 중 진사이트 내부 표시 이름이 따로 있는 것 (진사이트 카드 링크의 utm_source 등)
const PLATFORM_NAME: Record<string, string> = { businesscard: '진사이트 카드' };
export const platformName = (name: string) => PLATFORM_NAME[name] ?? name;
