import json
from pathlib import Path

from fastapi import HTTPException

from app.services.caption_provider import caption_provider


def main() -> None:
    sample_path = Path(__file__).with_name("youtube_samples.json")
    samples = json.loads(sample_path.read_text(encoding="utf-8"))
    results = []

    for sample in samples:
        try:
            response = caption_provider.fetch_english_captions(sample["id"])
            results.append({**sample, "success": True, "cues": len(response.captions)})
            print(f"PASS {sample['id']} {len(response.captions)} cues")
        except HTTPException as exc:
            results.append({**sample, "success": False, "status": exc.status_code, "error": exc.detail})
            print(f"FAIL {sample['id']} {exc.status_code} {exc.detail}")
        except Exception as exc:
            results.append({**sample, "success": False, "error": str(exc)})
            print(f"FAIL {sample['id']} unexpected: {exc}")

    success_count = sum(result["success"] for result in results)
    rate = success_count / len(results)
    report = {
        "sample_count": len(results),
        "success_count": success_count,
        "success_rate": round(rate, 4),
        "target": 0.8,
        "target_met": rate >= 0.8,
        "results": results,
    }
    output_path = Path(__file__).parents[2] / "reports" / "youtube-success-rate.json"
    output_path.parent.mkdir(exist_ok=True)
    output_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"RESULT {success_count}/{len(results)} = {rate:.1%}")

    if rate < 0.8:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
