"""기준 음성의 음색으로 새 대사를 만든다.

준비: pip install qwen-tts torch torchaudio  (모델은 처음 실행할 때 내려받음, 약 4GB)
사용: python3 speak.py T20 "저 지금 내려왔는데요." out.wav [--seed 7] [--model 모델_폴더]
"""
import argparse, json, pathlib

import numpy as np

HERE = pathlib.Path(__file__).parent


def trim(y, sr, pad=0.04, db=-38):
    """앞뒤 빈 소리를 자른다. 모델이 앞에 0.5초쯤 공백을 넣는다."""
    loud = np.flatnonzero(np.abs(y) > np.abs(y).max() * 10 ** (db / 20))
    if not len(loud):
        return y
    p = int(pad * sr)
    return y[max(0, loud[0] - p):loud[-1] + 3 * p]


def main():
    data = json.loads((HERE / "voices.json").read_text(encoding="utf-8"))
    voices = {v["id"]: v for v in data["voices"]}
    a = argparse.ArgumentParser()
    a.add_argument("id", choices=voices)
    a.add_argument("text")
    a.add_argument("out")
    a.add_argument("--seed", type=int, default=7)
    a.add_argument("--model", default=data["models"]["speak"])
    o = a.parse_args()

    import soundfile as sf
    import torch
    from qwen_tts import Qwen3TTSModel

    cuda = torch.cuda.is_available()
    model = Qwen3TTSModel.from_pretrained(
        o.model, device_map="cuda" if cuda else "cpu", dtype=torch.bfloat16 if cuda else torch.float32)
    prompt = model.create_voice_clone_prompt(
        ref_audio=str(HERE / voices[o.id]["reference"]), x_vector_only_mode=True)
    torch.manual_seed(o.seed)
    wav, sr = model.generate_voice_clone(
        text=o.text, language="Korean", voice_clone_prompt=prompt, max_new_tokens=400)
    sf.write(o.out, trim(np.asarray(wav[0]), sr), sr)
    print(o.out, f"{len(wav[0]) / sr:.1f}초")


if __name__ == "__main__":
    main()
