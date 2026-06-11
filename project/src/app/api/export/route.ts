import { NextRequest, NextResponse } from "next/server";
import type { Browser } from "puppeteer-core";
import { PDFDocument } from "pdf-lib";
import type { AspectRatio } from "@/types";
import { RATIO_DIMENSIONS } from "@/types";

// Puppeteer のレンダリングに時間がかかるため上限を引き上げ
export const maxDuration = 60;

interface SlideData {
  name: string;
  content: string;
}

interface RequestBody {
  slides: SlideData[];
  ratio: AspectRatio;
}

// HTML スライドのネイティブ解像度（ビューポート設定に使用）
const VIEWPORT = { width: 1920, height: 1080, deviceScaleFactor: 1 };

/**
 * Vercel 上ではサーバーレス用の軽量 Chromium (@sparticuz/chromium) を、
 * ローカルではフル版 puppeteer 同梱の Chrome を使用する
 */
async function launchBrowser(): Promise<Browser> {
  if (process.env.VERCEL) {
    const [{ default: chromium }, { default: puppeteerCore }] = await Promise.all([
      import("@sparticuz/chromium"),
      import("puppeteer-core"),
    ]);
    return puppeteerCore.launch({
      args: chromium.args,
      executablePath: await chromium.executablePath(),
      headless: true,
    });
  }

  const { default: puppeteer } = await import("puppeteer");
  const browser = await puppeteer.launch({
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
      "--disable-gpu",
    ],
  });
  // puppeteer 同梱の puppeteer-core とスタンドアロン版でバージョンが異なり
  // 型が一致しないため、API 互換のあるスタンドアロン版の型にキャストする
  return browser as unknown as Browser;
}

export async function POST(request: NextRequest) {
  let browser: Browser | undefined;

  try {
    const body: RequestBody = await request.json();
    const { slides, ratio } = body;

    if (!slides || slides.length === 0) {
      return NextResponse.json({ error: "スライドが指定されていません" }, { status: 400 });
    }
    if (slides.length > 100) {
      return NextResponse.json({ error: "一度にエクスポートできるスライドは最大100枚です" }, { status: 400 });
    }

    const dimensions = RATIO_DIMENSIONS[ratio] ?? RATIO_DIMENSIONS["16:9"];

    // Puppeteer 起動（環境に応じて Chromium を切り替え）
    browser = await launchBrowser();

    const pdfDoc = await PDFDocument.create();

    for (const slide of slides) {
      const page = await browser.newPage();
      try {
        await page.setViewport(VIEWPORT);

        // HTML コンテンツをセット（load 後にネットワーク待機で外部フォント等の読み込みを完了させる）
        await page.setContent(slide.content, {
          waitUntil: "load",
          timeout: 30_000,
        });
        // Google Fonts 等の外部リソース読み込み完了を待機
        await page.waitForNetworkIdle({ timeout: 10_000 }).catch(() => {
          // タイムアウト時は無視してレンダリングを続行
        });

        // 1ページ分の PDF を生成
        const pdfBytes = await page.pdf({
          width: dimensions.width,
          height: dimensions.height,
          printBackground: true,
        });

        // pdf-lib で結合用ドキュメントにページを追加
        const slidePdf = await PDFDocument.load(pdfBytes);
        const [slidePage] = await pdfDoc.copyPages(slidePdf, [0]);
        pdfDoc.addPage(slidePage);
      } finally {
        await page.close();
      }
    }

    const mergedPdf = await pdfDoc.save();
    const buffer = Buffer.from(mergedPdf);

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="slides.pdf"',
        "Content-Length": buffer.byteLength.toString(),
      },
    });
  } catch (error) {
    console.error("[export] PDF generation failed:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "PDF生成に失敗しました" },
      { status: 500 }
    );
  } finally {
    await browser?.close();
  }
}
