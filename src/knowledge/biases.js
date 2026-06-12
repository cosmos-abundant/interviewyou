/**
 * 오판의 심리학 — 찰리 멍거의 「인간 오판의 심리학」 25가지 경향.
 * 각 항목은 인터뷰 중 사용자의 발화에서 해당 편향을 감지하기 위한 '신호'와,
 * 그것을 비난 없이 비춰주기 위한 '거울 질문'을 포함한다.
 */
export const biases = [
  {
    id: "incentive",
    name: "보상·처벌 과잉반응 경향",
    en: "Reward and Punishment Superresponse",
    summary: "인센티브가 인지를 왜곡한다. '누구의 빵을 먹는지'가 판단을 결정한다.",
    signals: "조언자·이해관계자의 이익 구조를 언급하지 않고 그들의 말을 그대로 인용함",
    mirror: "그 조언을 해준 사람은 당신의 결정으로 무엇을 얻거나 잃나요?"
  },
  {
    id: "liking",
    name: "호감·사랑 경향",
    en: "Liking/Loving Tendency",
    summary: "좋아하는 대상의 결점을 무시하고 그의 의견에 동조한다.",
    signals: "특정 인물에 대한 강한 호감과 함께 그 사람의 판단을 무비판적으로 수용",
    mirror: "같은 말을 당신이 싫어하는 사람이 했다면 어떻게 들렸을까요?"
  },
  {
    id: "disliking",
    name: "반감·증오 경향",
    en: "Disliking/Hating Tendency",
    summary: "싫어하는 대상의 장점을 무시하고 사실을 왜곡한다.",
    signals: "특정 인물·집단에 대한 정보가 모두 부정적으로만 해석됨",
    mirror: "그 사람이 옳았던 적이 한 번이라도 있다면 언제였나요?"
  },
  {
    id: "doubt-avoidance",
    name: "의심 회피 경향",
    en: "Doubt-Avoidance Tendency",
    summary: "불확실성이 주는 불편함 때문에 서둘러 결론을 내린다.",
    signals: "결정의 근거보다 '빨리 끝내고 싶다'는 정서가 앞섬, 스트레스·압박 상황",
    mirror: "지금 결정을 일주일 미룬다면 실제로 잃는 것은 무엇인가요?"
  },
  {
    id: "inconsistency-avoidance",
    name: "비일관성 회피 경향",
    en: "Inconsistency-Avoidance Tendency",
    summary: "이미 한 약속·선언·습관과 일관되기 위해 새로운 증거를 거부한다.",
    signals: "'이미 그렇게 말했으니까', '여태 해온 게 있으니까'류의 근거",
    mirror: "과거의 내가 한 약속이 없었다면, 오늘의 나는 무엇을 선택할까요?"
  },
  {
    id: "curiosity",
    name: "호기심 경향",
    en: "Curiosity Tendency",
    summary: "호기심은 오판을 교정하는 힘이다(긍정적 경향 — 강화 대상).",
    signals: "스스로 질문을 만들어내는 모습",
    mirror: "그 질문을 더 밀고 나가면 무엇을 알게 될까요?"
  },
  {
    id: "fairness",
    name: "칸트식 공정성 경향",
    en: "Kantian Fairness Tendency",
    summary: "공정함에 대한 기대가 어긋나면 과도한 분노·보복 충동이 생긴다.",
    signals: "'공평하지 않다'는 분노가 의사결정의 중심에 있음",
    mirror: "공정함을 회복하는 것과 당신의 목표를 이루는 것, 지금 무엇이 우선인가요?"
  },
  {
    id: "envy",
    name: "시기·질투 경향",
    en: "Envy/Jealousy Tendency",
    summary: "남과의 비교가 욕구를 만든다. '내가 원하는 것'이 아니라 '남이 가진 것'을 좇는다.",
    signals: "목표 서술에 특정 타인·동료·SNS 비교가 반복적으로 등장",
    mirror: "아무도 그것을 가진 사람이 없다면, 여전히 그것을 원할까요?"
  },
  {
    id: "reciprocation",
    name: "보답 경향",
    en: "Reciprocation Tendency",
    summary: "받은 호의(또는 적의)에 자동으로 되갚으려 한다. 작은 호의가 큰 양보를 끌어낸다.",
    signals: "'그 사람이 잘해줬는데 거절하기 미안해서'류의 의무감",
    mirror: "그 호의가 없었다면 이 제안 자체는 받아들일 만한가요?"
  },
  {
    id: "association",
    name: "단순 연상 오류 경향",
    en: "Influence-from-Mere-Association",
    summary: "과거의 성공·고급 이미지·우연한 연결을 인과로 착각한다.",
    signals: "'지난번에 됐으니 이번에도', 브랜드·후광에 의존한 판단",
    mirror: "지난 성공에서 운이 차지한 비중은 몇 퍼센트였을까요?"
  },
  {
    id: "denial",
    name: "고통 회피적 심리 부정",
    en: "Simple, Pain-Avoiding Psychological Denial",
    summary: "현실이 너무 고통스러우면 사실 자체를 부정한다.",
    signals: "명백한 부정적 신호를 화제 전환·축소로 회피",
    mirror: "가장 받아들이기 힘든 사실 하나를 입 밖에 내본다면 무엇인가요?"
  },
  {
    id: "self-regard",
    name: "과도한 자기 존중 경향",
    en: "Excessive Self-Regard Tendency",
    summary: "자신의 능력·소유물·결정을 과대평가한다(소유효과 포함).",
    signals: "자신의 기여는 상세히, 타인·환경의 기여는 생략하여 서술",
    mirror: "당신과 똑같은 계획을 가진 낯선 사람을 평가한다면 몇 점을 주겠어요?"
  },
  {
    id: "overoptimism",
    name: "과잉 낙관 경향",
    en: "Overoptimism Tendency",
    summary: "잘되기를 바라는 마음이 확률 추정을 끌어올린다.",
    signals: "구체적 근거 없는 높은 성공 확신, 최악 시나리오 미검토",
    mirror: "이 계획이 실패했다고 가정해 봅시다. 무엇 때문에 실패했을까요? (프리모템)"
  },
  {
    id: "deprival",
    name: "박탈 과민반응 경향 (손실회피)",
    en: "Deprival-Superreaction Tendency",
    summary: "같은 크기라도 잃는 고통이 얻는 기쁨보다 훨씬 크게 느껴져, 잃지 않으려 무리한 결정을 한다.",
    signals: "매몰비용 집착, '여기까지 왔는데', 거의 가진 것을 놓친 분노",
    mirror: "지금 가진 것을 이미 잃었다고 치고, 오늘 새로 산다면 사겠어요?"
  },
  {
    id: "social-proof",
    name: "사회적 증거 경향",
    en: "Social-Proof Tendency",
    summary: "불확실할 때 남들이 하는 대로 따라 한다. 불안과 비슷한 처지의 사람들이 트리거.",
    signals: "'다들 그렇게 한다', '요즘 트렌드가' 류의 근거",
    mirror: "모두가 반대 방향으로 간다면, 당신의 판단은 달라지나요? 왜요?"
  },
  {
    id: "contrast",
    name: "대비 오반응 경향",
    en: "Contrast-Misreaction Tendency",
    summary: "절대값이 아니라 직전 비교 대상과의 차이로 판단한다(앵커링의 사촌).",
    signals: "기준점(연봉·가격·과거 조건) 대비로만 옵션을 평가",
    mirror: "비교 대상을 모두 지우고, 이 선택지 단독으로는 어떤가요?"
  },
  {
    id: "stress",
    name: "스트레스 영향 경향",
    en: "Stress-Influence Tendency",
    summary: "급성 스트레스는 시스템1을 강화해 성급하고 극단적인 결정을 만든다.",
    signals: "수면·건강·시한 압박 언급과 함께 극단적 선택지만 고려",
    mirror: "이 결정, 푹 자고 난 다음 주의 당신에게 맡겨도 같은 결론일까요?"
  },
  {
    id: "availability",
    name: "가용성 오인 경향",
    en: "Availability-Misweighing Tendency",
    summary: "쉽게 떠오르는 것(생생한 것, 최근 것)을 과대평가한다. '쉽게 구할 수 있는 것이 중요해 보인다.'",
    signals: "최근 사건·극적인 사례 하나가 판단의 중심 근거",
    mirror: "그 사례 말고, 통계나 기저율은 무엇을 말하나요?"
  },
  {
    id: "use-it-or-lose-it",
    name: "불사용 위축 경향",
    en: "Use-It-or-Lose-It Tendency",
    summary: "쓰지 않는 기술은 퇴화한다. 유지하려면 연습이 필요하다.",
    signals: "과거 역량을 현재 역량으로 가정하는 계획",
    mirror: "그 능력을 마지막으로 실전에서 쓴 게 언제인가요?"
  },
  {
    id: "drug",
    name: "약물·중독성 자극 오용 경향",
    en: "Drug-Misinfluence Tendency",
    summary: "중독성 자극(알코올, 도박성 보상, 무한 피드 등)은 인지와 부정 기제를 동시에 망가뜨린다.",
    signals: "판단 시점의 컨디션·중독적 행동 패턴 언급",
    mirror: "그 습관이 없는 한 주를 보낸 뒤에도 같은 결정을 내릴까요?"
  },
  {
    id: "senescence",
    name: "노화 영향 경향",
    en: "Senescence-Misinfluence Tendency",
    summary: "나이 들수록 새 기술 습득은 어려워지지만, 즐겁게 계속 배우는 사람은 유지한다.",
    signals: "학습 가능성에 대한 고정관념",
    mirror: "최근 1년 안에 새로 배운 것이 있다면 무엇인가요?"
  },
  {
    id: "authority",
    name: "권위 오인 경향",
    en: "Authority-Misinfluence Tendency",
    summary: "권위자를 따르도록 진화했기에, 권위자가 틀려도 따른다(밀그램).",
    signals: "직함·명성을 근거로 내용 검증 생략",
    mirror: "그 전문가의 '근거'를 직함 없이 들었다면 설득력이 있나요?"
  },
  {
    id: "twaddle",
    name: "헛소리 경향",
    en: "Twaddle Tendency",
    summary: "사람은 중요하지 않은 말을 많이 한다. 핵심 업무와 잡음을 구분해야 한다.",
    signals: "긴 서술 속에 정작 핵심 질문·결정 사항이 묻혀 있음",
    mirror: "방금 이야기 전체를 한 문장으로 줄이면 무엇이 남나요?"
  },
  {
    id: "reason-respecting",
    name: "이유 존중 경향",
    en: "Reason-Respecting Tendency",
    summary: "사람은 '이유'가 붙으면 따른다. 가짜 이유에도 움직인다는 게 함정.",
    signals: "'~때문에'라는 이유가 실제 인과와 무관함",
    mirror: "그 이유를 빼고도 그 요구는 정당한가요?"
  },
  {
    id: "lollapalooza",
    name: "롤라팔루자 경향",
    en: "Lollapalooza Tendency",
    summary: "여러 편향이 같은 방향으로 결합하면 극단적 결과가 나온다. 가장 위험한 순간.",
    signals: "위 편향 중 3개 이상이 한 결정에서 동시에 감지됨",
    mirror: "지금 이 결정을 밀어붙이는 힘이 몇 겹인지 함께 세어볼까요?"
  }
];

/** 시스템 프롬프트 주입용 압축 다이제스트 */
export function biasDigest() {
  return biases
    .map(b => `- ${b.name}(${b.en}): ${b.summary} | 감지신호: ${b.signals} | 거울질문: "${b.mirror}"`)
    .join("\n");
}
