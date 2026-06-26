import Link from "next/link"

export default function HomePage() {
  return (
    <div>
      {/* ヒーロー */}
      <section className="bg-white border-b border-gray-200 py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            美術展を、もっと楽しく。
          </h1>
          <p className="text-lg text-gray-600 mb-8">
            全国の美術館・博物館で開催中の特別展を探して、<br />
            記録して、みんなの口コミを参考にしよう。
          </p>
          <div className="flex gap-4 justify-center">
            <Link
              href="/exhibitions"
              className="bg-gray-900 text-white px-6 py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors"
            >
              展覧会を探す
            </Link>
            <Link
              href="/login"
              className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg font-medium hover:bg-gray-50 transition-colors"
            >
              無料で登録する
            </Link>
          </div>
        </div>
      </section>

      {/* 特徴 */}
      <section className="max-w-5xl mx-auto px-4 py-16">
        <h2 className="text-2xl font-bold text-center mb-12">アートめぐりでできること</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: "🔍",
              title: "展覧会を探す",
              desc: "都道府県・ジャンル・開催状況で絞り込み。全国の特別展を一覧で確認。",
            },
            {
              icon: "📝",
              title: "記録する",
              desc: "「行った」ボタンで訪問を記録。星評価と口コミで感想を残せる。",
            },
            {
              icon: "📅",
              title: "行きたいリスト",
              desc: "気になる展覧会をリストに追加。もうすぐ終了の展示は通知でお知らせ。",
            },
          ].map((feature) => (
            <div key={feature.title} className="text-center p-6 bg-white rounded-xl border border-gray-200">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="font-bold text-lg mb-2">{feature.title}</h3>
              <p className="text-gray-600 text-sm leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
