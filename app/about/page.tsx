import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "アートめぐりとは？" }

export default function AboutPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <p className="text-sm text-warm-muted mb-2">
        <Link href="/" className="hover:text-terracotta transition-colors">トップ</Link>
        {" "}／ アートめぐりとは？
      </p>
      <h1 className="text-3xl font-bold text-foreground mb-12">アートめぐりとは？</h1>

      <div className="space-y-14 text-foreground leading-relaxed">

        {/* ── サイトの説明 ── */}
        <section>
          <h2 className="text-xl font-bold text-foreground mb-4 pb-2 border-b border-warm-border">
            サイトの説明
          </h2>
          <div className="space-y-4 text-sm">
            <p>
              「アートめぐり」は、日本全国の美術館・博物館で開催される特別展の情報を一か所に集め、
              展覧会の発見・記録・口コミ共有ができるポータルサイトです。
            </p>
            <p>
              展覧会は、一期一会の体験です。全国各地で毎月多くの企画展が開かれていますが、
              「気になってたのに、もう終わってた」「行ったはいいけど、感想を残す場所がない」
              という経験をした方は多いのではないでしょうか。
            </p>
            <p>
              アートめぐりでは次のことができます。
            </p>
            <ul className="space-y-2 pl-4">
              {[
                "都道府県・キーワードから全国の展覧会を検索する",
                "「行った」ボタンで訪問を記録し、口コミ・タグで感想を残す",
                "「行きたい」リストに追加して、会期終了前にチェックする",
                "みんなの口コミから、混雑状況や鑑賞のコツを事前に把握する",
                "マイページで、自分のアート鑑賞履歴を振り返る",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-0.5 text-warm-muted shrink-0">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p>
              ログインなしでも展覧会の閲覧や口コミの参照が可能です。
              記録・投稿機能を使うには無料のアカウント登録が必要です。
            </p>
          </div>
        </section>

        {/* ── 立ち上げのきっかけ ── */}
        <section>
          <h2 className="text-xl font-bold text-foreground mb-4 pb-2 border-b border-warm-border">
            立ち上げのきっかけ
          </h2>
          <div className="space-y-4 text-sm">
            <p>
              このサイトを作ろうと思ったのは、ある大型企画展に行き損ねたことがきっかけです。
              友人から「あの展覧会すごかったよ」と聞き、すぐに行こうと調べたところ、
              その日がちょうど最終日。チケットも売り切れていました。
            </p>
            <p>
              そのとき、「もし事前に展覧会の情報をまとめてチェックできる場所があれば」と感じました。
              美術館の公式サイトや各種情報サービスを見回しても、全国の展覧会を横断的に検索し、
              自分の訪問履歴と紐づけて管理できる場所はなかなか見当たりませんでした。
            </p>
            <p>
              また、美術鑑賞は人によって好みや視点が大きく異なります。
              「混雑していたか」「音声ガイドはおすすめか」「ゆっくり見られるか」といった実用的な情報は、
              訪れた人の生の声が一番参考になります。
              そうした体験の声を集め、次に行く人の役に立てるサイトを作りたいと考えました。
            </p>
          </div>
        </section>

        {/* ── このサイトでやりたいこと ── */}
        <section>
          <h2 className="text-xl font-bold text-foreground mb-4 pb-2 border-b border-warm-border">
            このサイトでやりたいこと
          </h2>
          <div className="space-y-4 text-sm">
            <p>
              アートめぐりは、まだ生まれたばかりのサイトです。
              現在は基本的な機能を提供していますが、今後も以下のような機能を加えていきたいと考えています。
            </p>
            <div className="space-y-5">
              {[
                {
                  title: "展覧会情報の充実",
                  body: "登録されている展覧会・美術館の数をさらに増やし、地方の小さなギャラリーや企画展まで網羅できるようにしていきたいと思っています。情報の正確性と鮮度も継続して改善します。",
                },
                {
                  title: "口コミ文化の醸成",
                  body: "展覧会の感想は、人に伝えることで初めて共有の価値を持ちます。気軽に書き残せる口コミの仕組みをさらに使いやすくし、アート鑑賞の感動を誰もがシェアできる文化を育てていきたいです。",
                },
                {
                  title: "パーソナルなアートの記録",
                  body: "「どの美術館に何回行ったか」「何都道府県の展覧会を鑑賞したか」といった、自分だけのアート鑑賞年表を作れる機能を強化していきます。10年後に振り返っても楽しい記録になるように。",
                },
                {
                  title: "コミュニティの形成",
                  body: "好きなジャンルや美術館で繋がれる仕組みや、「この展覧会が好きな人はこちらも」といったレコメンド機能なども構想中です。一人でアートを楽しむだけでなく、共通の趣味を持つ人と出会えるプラットフォームを目指しています。",
                },
              ].map(({ title, body }) => (
                <div key={title}>
                  <p className="font-semibold text-foreground mb-1">{title}</p>
                  <p>{body}</p>
                </div>
              ))}
            </div>
            <p className="mt-4 text-warm-muted">
              ご意見・ご要望があればぜひお聞かせください。みなさんの声をもとに、より良いサービスにしていきます。
            </p>
          </div>
        </section>

        <div className="pt-4 border-t border-warm-border">
          <Link
            href="/exhibitions"
            className="inline-block bg-terracotta text-white px-6 py-3 rounded-lg text-sm font-medium hover:bg-terracotta-hover transition-colors"
          >
            展覧会を探してみる
          </Link>
        </div>
      </div>
    </div>
  )
}
