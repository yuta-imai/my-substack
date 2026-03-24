import { json, redirect } from "@remix-run/cloudflare";
import type { ActionFunctionArgs } from "@remix-run/cloudflare";
import { Form, useActionData, useNavigation } from "@remix-run/react";
import { login } from "~/lib/api";

export async function action({ request }: ActionFunctionArgs) {
  const formData = await request.formData();
  const substackSid = String(formData.get("substackSid") || "").trim();
  const substackLli = String(formData.get("substackLli") || "").trim();

  if (!substackSid || !substackLli) {
    return json({ error: "両方の Cookie を入力してください" }, { status: 400 });
  }

  try {
    const result = await login(substackSid, substackLli);
    const headers = new Headers();
    if (result.__setCookie) {
      headers.set("Set-Cookie", result.__setCookie);
    }
    return redirect("/feed", { headers });
  } catch {
    return json({ error: "認証に失敗しました。Cookie が正しいか確認してください。" }, { status: 401 });
  }
}

export default function LoginPage() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <div className="min-h-full flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-orange-500">Substack Reader</h1>
          <p className="text-gray-400 mt-2">日本語翻訳付きフィードリーダー</p>
        </div>

        <div className="bg-gray-900 rounded-xl p-6 shadow-xl border border-gray-800">
          <h2 className="text-xl font-semibold mb-4">ログイン</h2>

          <div className="bg-gray-800 rounded-lg p-4 mb-6 text-sm text-gray-300">
            <p className="font-medium text-gray-200 mb-2">Cookie の取得方法:</p>
            <ol className="list-decimal pl-4 space-y-1">
              <li>ブラウザで <a href="https://substack.com" target="_blank" rel="noopener noreferrer" className="text-orange-400 hover:underline">substack.com</a> にログイン</li>
              <li>DevTools を開く (F12)</li>
              <li>Application → Cookies → substack.com</li>
              <li><code className="bg-gray-700 px-1 rounded">substack.sid</code> と <code className="bg-gray-700 px-1 rounded">substack.lli</code> の値をコピー</li>
            </ol>
          </div>

          <Form method="post" className="space-y-4">
            <div>
              <label htmlFor="substackSid" className="block text-sm font-medium text-gray-300 mb-1">
                substack.sid
              </label>
              <input
                type="text"
                id="substackSid"
                name="substackSid"
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder="Cookie の値を貼り付け"
              />
            </div>

            <div>
              <label htmlFor="substackLli" className="block text-sm font-medium text-gray-300 mb-1">
                substack.lli
              </label>
              <input
                type="text"
                id="substackLli"
                name="substackLli"
                required
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                placeholder="Cookie の値を貼り付け"
              />
            </div>

            {actionData?.error && (
              <div className="bg-red-900/50 border border-red-700 rounded-lg p-3 text-red-300 text-sm">
                {actionData.error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-orange-600 hover:bg-orange-500 disabled:bg-orange-800 disabled:cursor-not-allowed text-white font-medium py-2.5 rounded-lg transition-colors"
            >
              {isSubmitting ? "認証中..." : "ログイン"}
            </button>
          </Form>
        </div>
      </div>
    </div>
  );
}
