from pathlib import Path
from typing import Dict, List, Tuple

import torch
import torch.nn as nn
from PIL import Image
from torchvision import models, transforms

from gradcam import GradCAM, overlay_heatmap_to_base64

WEIGHTS_PATH = Path(__file__).parent / "weights" / "efficientnet_b0_freshvision.pth"

DEFAULT_LABELS: List[str] = [
    "Fresh Apple",
    "Rotten Apple",
    "Fresh Banana",
    "Rotten Banana",
    "Fresh Orange",
    "Rotten Orange",
    "Fresh Tomato",
    "Rotten Tomato",
    "Fresh Broccoli",
    "Rotten Broccoli",
]

TRANSFORM = transforms.Compose(
    [
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(
            mean=[0.485, 0.456, 0.406],
            std=[0.229, 0.224, 0.225],
        ),
    ]
)


class FreshVisionModel:
    def __init__(self, weights_path: Path = WEIGHTS_PATH, labels: List[str] = DEFAULT_LABELS) -> None:
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self.labels = labels
        self.weights_path = weights_path
        self.is_loaded = False
        self.model: nn.Module = models.efficientnet_b0(weights=None)
        in_features = self.model.classifier[1].in_features
        self.model.classifier[1] = nn.Linear(in_features, len(labels))

        if weights_path.exists():
            state = torch.load(weights_path, map_location=self.device)
            self.model.load_state_dict(state)
            self.model.to(self.device)
            self.model.eval()
            self.is_loaded = True

    def predict(self, image: Image.Image) -> Tuple[Dict[str, object], str]:
        if not self.is_loaded:
            raise RuntimeError(
                f"Fine-tuned EfficientNet-B0 checkpoint not found at {self.weights_path}. "
                "Train and save your model weights before running inference."
            )

        tensor = TRANSFORM(image.convert("RGB")).unsqueeze(0).to(self.device)
        with torch.no_grad():
            probs = torch.softmax(self.model(tensor), dim=1)[0]
            conf, pred_idx = torch.max(probs, dim=0)

        label = self.labels[int(pred_idx.item())]
        parts = label.split(" ", 1)
        freshness_status = "Fresh" if parts[0] == "Fresh" else "Rotten"
        produce_name = parts[1] if len(parts) > 1 else label

        # Compute native Grad-CAM on the last EfficientNet-B0 conv block
        target_layer = self.model.features[-1]
        cam_extractor = GradCAM(self.model, target_layer)
        try:
            cam_map = cam_extractor.generate(tensor.requires_grad_(True), int(pred_idx.item()))
        finally:
            cam_extractor.close()

        gradcam_data_url = overlay_heatmap_to_base64(image, cam_map, alpha=0.45)

        return (
            {
                "produceName": produce_name,
                "freshnessStatus": freshness_status,
                "confidence": round(float(conf.item()) * 100.0, 2),
                "modelEngine": "EfficientNet-B0 (PyTorch)",
            },
            gradcam_data_url,
        )
