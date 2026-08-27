from __future__ import annotations

import os
import time
import unittest
import zipfile
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Event, Thread
from unittest.mock import patch

from backend.app.core.pathsafety import resolve_under, validate_token
from backend.app.core.report_generator import export_report_bundle


class ExportReportBundleTests(unittest.TestCase):
    def test_export_does_not_pack_or_grow_the_zip_itself(self) -> None:
        with TemporaryDirectory() as tmp:
            reports_dir = Path(tmp)
            run_id = "20260827_demo"
            report_dir = reports_dir / run_id
            report_dir.mkdir()

            (report_dir / "report_summary.json").write_text('{"ok": true}', encoding="utf-8")
            (report_dir / "metrics.json").write_text('{"metrics": 1}', encoding="utf-8")
            (report_dir / "roc_test.png").write_bytes(os.urandom(256 * 1024))
            leftover_zip = report_dir / f"{run_id}_report_bundle.zip"
            leftover_zip.write_bytes(os.urandom(512 * 1024))

            size_limit = 2 * 1024 * 1024
            exploded = Event()

            def watch() -> None:
                while not exploded.is_set():
                    if leftover_zip.exists() and leftover_zip.stat().st_size > size_limit:
                        exploded.set()
                        return
                    time.sleep(0.02)

            watcher = Thread(target=watch, daemon=True)
            watcher.start()

            with patch("backend.app.core.report_generator.REPORTS_DIR", reports_dir):
                first = export_report_bundle(run_id)
                second = export_report_bundle(run_id)

            self.assertFalse(exploded.is_set(), "zip grew without bound while packing")
            self.assertEqual(first, leftover_zip)
            self.assertEqual(second, leftover_zip)

            with zipfile.ZipFile(first) as zf:
                names = set(zf.namelist())
            self.assertIn("report_summary.json", names)
            self.assertIn("roc_test.png", names)
            self.assertNotIn(first.name, names)
            self.assertTrue(all(not name.lower().endswith(".zip") for name in names))

            payload_bytes = sum(
                path.stat().st_size
                for path in report_dir.iterdir()
                if path.is_file() and path.suffix.lower() != ".zip"
            )
            self.assertLess(first.stat().st_size, payload_bytes + 64 * 1024)

    def test_export_rejects_path_escape_run_ids(self) -> None:
        with TemporaryDirectory() as tmp:
            reports_dir = Path(tmp)
            with patch("backend.app.core.report_generator.REPORTS_DIR", reports_dir):
                for bad in ("/tmp", "..", "../reports", "a/b", "foo/../bar"):
                    with self.subTest(run_id=bad):
                        with self.assertRaises(ValueError):
                            export_report_bundle(bad)


class PathSafetyTests(unittest.TestCase):
    def test_validate_token_rejects_escapes(self) -> None:
        for bad in ("/tmp", "..", "a/b", r"x\y", "", "  "):
            with self.subTest(value=bad):
                with self.assertRaises(ValueError):
                    validate_token(bad, field="run_id")

    def test_resolve_under_blocks_parent_and_absolute_escape(self) -> None:
        with TemporaryDirectory() as tmp:
            base = Path(tmp)
            with self.assertRaises(ValueError):
                resolve_under(base, "..", "passwd")
            with self.assertRaises(ValueError):
                resolve_under(base, "/etc/passwd")
            inside = resolve_under(base, "ok.csv")
            self.assertEqual(inside.parent, base.resolve())


class ProgressStoreTests(unittest.TestCase):
    def test_progress_updates_and_finishes(self) -> None:
        from backend.app.core.progress import finish_job, get_job, start_job, update_job

        job_id = "job-progress-demo"
        start_job(job_id, "start")
        update_job(job_id, 40, "halfway")
        snapshot = get_job(job_id)
        self.assertEqual(snapshot["percent"], 40)
        self.assertEqual(snapshot["message"], "halfway")
        finish_job(job_id, "done")
        done = get_job(job_id)
        self.assertEqual(done["percent"], 100)
        self.assertEqual(done["status"], "success")


if __name__ == "__main__":
    unittest.main()
