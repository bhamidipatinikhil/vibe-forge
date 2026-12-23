"""Synthetic, deterministic dataset for the template smoke model."""

from __future__ import annotations

import numpy as np
import numpy.typing as npt

FloatArray = npt.NDArray[np.float64]
IntArray = npt.NDArray[np.int64]


def make_dataset(n_samples: int, seed: int) -> tuple[FloatArray, IntArray]:
    """Return a linearly separable two-class dataset.

    Args:
        n_samples: Number of rows to generate.
        seed: Seed for the generator; the same seed always returns the same data.

    Returns:
        A ``(features, labels)`` pair shaped ``(n_samples, 2)`` and ``(n_samples,)``.

    """
    if n_samples < 1:
        msg = "n_samples must be positive"
        raise ValueError(msg)
    rng = np.random.default_rng(seed)
    features = rng.normal(size=(n_samples, 2))
    labels = (features[:, 0] + features[:, 1] > 0).astype(np.int64)
    return features, labels
