"""감정 보이스 후보를 만든다. 목록은 game/data/voice-clips.json, 음색은 voices.json의 기준 음성.

사용: python3 make_clips.py 출력_폴더 [--takes 2] [--seed 1] [--only T20/ne,ceo/ya] [--model 모델_폴더]
출력: <출력_폴더>/<인물>/<key>.<seed>-<번호>.wav  (고르는 일은 따로 한다)
"""
import argparse, json, pathlib

import numpy as np

from speak import trim

HERE = pathlib.Path(__file__).parent


def jobs(cfg):
    for who, kind in cfg["people"].items():
        skip = cfg["skip"].get(who, [])
        for w in cfg["words"][kind]:
            if w["key"] not in skip:
                yield who, w["key"], w["say"]
        for key, say in cfg["sounds"].items():
            yield who, key, say


def main():
    cfg = json.loads((HERE / "../../game/data/voice-clips.json").read_text(encoding="utf-8"))
    data = json.loads((HERE / "voices.json").read_text(encoding="utf-8"))
    a = argparse.ArgumentParser()
    a.add_argument("out", type=pathlib.Path)
    a.add_argument("--takes", type=int, default=2)
    a.add_argument("--seed", type=int, default=1)
    a.add_argument("--only", default="")
    a.add_argument("--batch", type=int, default=12)
    a.add_argument("--model", default=data["models"]["speak"])
    o = a.parse_args()
    only = set(filter(None, o.only.split(",")))
    todo = [j for j in jobs(cfg) if not only or f"{j[0]}/{j[1]}" in only]

    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel

    cuda = torch.cuda.is_available()
    model = Qwen3TTSModel.from_pretrained(
        o.model, device_map="cuda" if cuda else "cpu", dtype=torch.bfloat16 if cuda else torch.float32)
    refs = {v["id"]: model.create_voice_clone_prompt(ref_audio=str(HERE / v["reference"]), x_vector_only_mode=True)[0]
            for v in data["voices"]}
    todo = [(*j, n) for j in todo for n in range(o.takes)]
    torch.manual_seed(o.seed)
    for i in range(0, len(todo), o.batch):
        part = todo[i:i + o.batch]
        wavs, sr = model.generate_voice_clone(
            text=[j[2] for j in part], language=["Korean"] * len(part),
            voice_clone_prompt=[refs[j[0]] for j in part], max_new_tokens=36)
        for (who, key, _, n), wav in zip(part, wavs):
            f = o.out / who / f"{key}.{o.seed}-{n}.wav"
            f.parent.mkdir(parents=True, exist_ok=True)
            sf.write(f, trim(np.asarray(wav), sr), sr)
        print(min(i + o.batch, len(todo)), "/", len(todo), flush=True)


if __name__ == "__main__":
    main()
