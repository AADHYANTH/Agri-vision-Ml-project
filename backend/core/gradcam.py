from __future__ import annotations

import base64
from functools import lru_cache

import cv2
import numpy as np
import tensorflow as tf


@lru_cache(maxsize=1)
def _build_grad_model(model):
    """Grad-CAM on the DenseNet121 backbone output (final spatial feature map).

    Layer-by-layer rewiring fails on DenseNet concat branches. Reusing
    ``model.output`` also breaks the tape graph; the classification head must be
    rebuilt from the backbone tensor through ``model.layers[1:]``.
    """
    inp = model.input
    backbone_out = model.get_layer("densenet121")(inp)
    x = backbone_out
    for layer in model.layers[1:]:
        x = layer(x)
    return tf.keras.Model(inputs=inp, outputs=[backbone_out, x])


def generate_gradcam_overlay(
    model,
    preprocessed_batch: np.ndarray,
    original_rgb: np.ndarray,
    class_index: int,
) -> str:
    """Build a Grad-CAM heatmap overlay and return a base64-encoded PNG."""
    grad_model = _build_grad_model(model)

    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(preprocessed_batch, training=False)
        tape.watch(conv_outputs)
        loss = predictions[:, class_index]

    gradients = tape.gradient(loss, conv_outputs)
    if gradients is None:
        raise ValueError("Grad-CAM gradients could not be computed.")

    pooled_gradients = tf.reduce_mean(gradients, axis=(0, 1, 2))
    conv_outputs = conv_outputs[0]
    heatmap = tf.reduce_sum(conv_outputs * pooled_gradients, axis=-1)
    heatmap = tf.maximum(heatmap, 0)
    heatmap /= tf.reduce_max(heatmap) + 1e-8
    heatmap = heatmap.numpy()

    heatmap_resized = cv2.resize(
        heatmap,
        (original_rgb.shape[1], original_rgb.shape[0]),
        interpolation=cv2.INTER_LINEAR,
    )
    heatmap_uint8 = np.uint8(255 * heatmap_resized)
    heatmap_color = cv2.applyColorMap(heatmap_uint8, cv2.COLORMAP_JET)
    heatmap_rgb = cv2.cvtColor(heatmap_color, cv2.COLOR_BGR2RGB)

    overlay = cv2.addWeighted(original_rgb, 0.55, heatmap_rgb, 0.45, 0)
    ok, png = cv2.imencode(".png", cv2.cvtColor(overlay, cv2.COLOR_RGB2BGR))
    if not ok:
        raise ValueError("Could not encode Grad-CAM image.")
    return base64.b64encode(png).decode("ascii")
