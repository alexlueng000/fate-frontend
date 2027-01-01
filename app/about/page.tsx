import Link from 'next/link';
export default function AboutPage() {
  return (
    <div className="yf site">
      <div className="frame">
        <div className="about">
          <div className="introlabel">关于易凡</div>
          <h1>把选择，留在自己手里。</h1>
          <p>
            遇到选择时，我们有时会反复问同一个问题。要不要换工作？一段关系还值得继续吗？易凡想陪你把问题说完整，听清自己真正关心的是什么。
          </p>
          <div className="banner"></div>
          <h2>我们怎样陪你思考</h2>
          <p>
            易凡将八字、六爻的传统文化视角与 AI
            对话结合。八字从出生资料出发，聊聊你在不同阶段的性格与节奏。六爻从当下的一件事出发，帮你整理选择、顾虑和可以核实的信息。
          </p>
          <h2>解读有边界</h2>
          <p>
            我们不承诺结果。涉及身体健康、财务或法律的决定，请咨询相应的专业人士。你可以随时停下，也可以不提供出生资料，用六爻讨论具体的事。
          </p>
          <Link href="/faq" className="accent">
            了解常见问题 →
          </Link>
          　<Link href="mailto:windy46825@163.com">联系客服</Link>
        </div>
      </div>
    </div>
  );
}
