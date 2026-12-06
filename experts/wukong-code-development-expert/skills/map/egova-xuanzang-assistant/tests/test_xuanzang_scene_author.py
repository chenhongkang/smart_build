import copy
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import xuanzang_scene_author as author
from xuanzang_project import XuanzangError


class SceneAuthorTests(unittest.TestCase):
    def setUp(self):
        self.style = {"base": {"moduleName": "Point"}, "configuration": [
            {"name": "base", "value": [{"name": "name", "value": "old", "type": "z-input"}]}]}
        self.component = {"id": 9, "style": self.style, "data": {"id": 77, "type": "STATIC", "controlledEnable": False}}
        self.detail = {"info": {"id": 1, "uid": "scene"}, "detail": [{"components": [self.component]}]}

    def test_confirmation_blocks_before_request(self):
        client = Mock()
        with self.assertRaises(XuanzangError):
            author.create_scene(client, "scene", "pack", "group")
        with self.assertRaises(XuanzangError):
            author.add_component(client, "1", 5, 1)
        with self.assertRaises(XuanzangError):
            author.configure_component(client, "1", 9, {"showEnable": 1})
        client.request.assert_not_called()

    def test_patch_preserves_original_metadata(self):
        result = author.patch_style(self.style, {"base.name": "new"})
        self.assertEqual(self.style["configuration"][0]["value"][0]["value"], "old")
        self.assertEqual(result["configuration"][0]["value"][0]["type"], "z-input")
        with self.assertRaises(XuanzangError):
            author.patch_style(self.style, {"base.unknown": True})

    def test_create_uses_template_and_readback(self):
        client = Mock()
        client.request.side_effect = [[], {"hasError": False}, [{"name": "test", "uid": "uid"}],
                                      {"info": {"name": "test", "packUid": "pack", "uid": "uid"}}]
        author.create_scene(client, "test", "pack", "group", "2", confirmed=True)
        payload = client.request.call_args_list[1].args[2]
        values = {field["name"]: field.get("value") for field in payload["style"]}
        self.assertEqual((values["width"], values["height"]), (360, 700))
        self.assertNotIn("id", payload)

    def test_duplicate_create_has_no_write(self):
        client = Mock()
        client.request.return_value = [{"name": "test"}]
        with self.assertRaises(XuanzangError):
            author.create_scene(client, "test", "pack", "group", confirmed=True)
        self.assertEqual(client.request.call_count, 1)

    def test_add_reads_new_instance(self):
        client = Mock()
        after = copy.deepcopy(self.detail)
        after["detail"][0]["components"].append({"id": 10, "componentId": 5})
        with patch.object(author, "resolve_scene", return_value=({"uid": "scene"}, self.detail)), patch.object(author, "read_detail", return_value=after):
            result = author.add_component(client, "1", 5, 3, confirmed=True)
        self.assertEqual(result["id"], 10)
        self.assertEqual(client.request.call_args.args[2], {"sceneId": 1, "componentId": 5, "level": 3})

    def test_configure_encrypts_separate_style_and_data(self):
        client = Mock()
        after = copy.deepcopy(self.detail)
        after["detail"][0]["components"][0]["style"] = author.patch_style(self.style, {"base.name": "new"})
        after["detail"][0]["components"][0]["data"]["controlledEnable"] = True
        after["detail"][0]["components"][0]["showEnable"] = 1
        with patch.object(author, "resolve_scene", return_value=({"uid": "scene"}, self.detail)), patch.object(author, "read_detail", return_value=after), patch.object(author, "sm2_encrypt_values", return_value=["encrypted-style", "encrypted-data"]) as encrypt:
            author.configure_component(client, "1", 9, {"styleValues": {"base.name": "new"}, "data": {"controlledEnable": True}, "showEnable": 1}, confirmed=True)
        plaintext = encrypt.call_args.args[1]
        self.assertEqual(json.loads(plaintext[1])["id"], 77)
        self.assertFalse(self.component["data"]["controlledEnable"])
        self.assertEqual(client.request.call_args_list[0].args[2]["style"], "encrypted-style")
        self.assertEqual(client.request.call_args_list[1].args[2], {"data": "encrypted-data"})

    def test_readback_mismatch_fails(self):
        with patch.object(author, "resolve_scene", return_value=({"uid": "scene"}, self.detail)), patch.object(author, "read_detail", return_value=self.detail), patch.object(author, "sm2_encrypt_values", return_value=["cipher"]):
            with self.assertRaises(XuanzangError):
                author.configure_component(Mock(), "1", 9, {"styleValues": {"base.name": "new"}}, confirmed=True)

    def test_data_id_cannot_be_replaced(self):
        client = Mock()
        with patch.object(author, "resolve_scene", return_value=({"uid": "scene"}, self.detail)):
            with self.assertRaises(XuanzangError):
                author.configure_component(client, "1", 9, {"data": {"id": 99}}, confirmed=True)
        client.request.assert_not_called()


if __name__ == "__main__":
    unittest.main()
