"""
Test script to verify Chatterbox TTS installation
Run this to test if TTS is working before starting the full system
"""

import sys

try:
    print("Testing Chatterbox TTS installation...")
    
    # Import Chatterbox
    from chatterbox.mtl_tts import ChatterboxMultilingualTTS
    import torchaudio as ta
    import torch
    
    print(f"PyTorch version: {torch.__version__}")
    print(f"TorchAudio version: {ta.__version__}")
    print(f"CUDA available: {torch.cuda.is_available()}")
    
    device = "cuda" if torch.cuda.is_available() else "cpu"
    print(f"Using device: {device}")
    
    print("\nLoading TTS model (this may take a while on first run)...")
    model = ChatterboxMultilingualTTS.from_pretrained(device=device)
    print("Model loaded successfully!")
    
    # Test English
    print("\nTesting English TTS...")
    wav_en = model.generate("Hello, this is a test", language_id="en")
    ta.save("test_en.wav", wav_en, model.sr)
    print("English audio saved to test_en.wav")
    
    # Test Swahili
    print("\nTesting Swahili TTS...")
    wav_sw = model.generate("Habari, hii ni jaribio", language_id="sw")
    ta.save("test_sw.wav", wav_sw, model.sr)
    print("Swahili audio saved to test_sw.wav")
    
    print("\n✅ All tests passed! TTS is working correctly.")
    
except ImportError as e:
    print(f"❌ Import error: {e}")
    print("Please run: pip install -r requirements.txt")
    sys.exit(1)
except Exception as e:
    print(f"❌ Error: {e}")
    sys.exit(1)
