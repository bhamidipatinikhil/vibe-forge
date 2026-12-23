"""A tiny logistic-regression model with deterministic training."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Self, TypedDict

import numpy as np
import numpy.typing as npt

FloatArray = npt.NDArray[np.float64]
IntArray = npt.NDArray[np.int64]


class ModelState(TypedDict):
    """JSON-serialisable model state."""

    learning_rate: float
    epochs: int
    seed: int
    weights: list[float]
    bias: float


@dataclass
class LogisticRegression:
    """Binary logistic regression trained with full-batch gradient descent."""

    learning_rate: float = 0.1
    epochs: int = 200
    seed: int = 0
    weights: FloatArray = field(default_factory=lambda: np.zeros(2, dtype=np.float64))
    bias: float = 0.0

    def fit(self, features: FloatArray, labels: IntArray) -> Self:
        """Train the model, resetting the parameters from ``seed``."""
        if features.shape[0] != labels.shape[0]:
            msg = "features and labels must have the same number of rows"
            raise ValueError(msg)
        rng = np.random.default_rng(self.seed)
        self.weights = np.asarray(rng.normal(scale=0.01, size=features.shape[1]), dtype=np.float64)
        self.bias = 0.0
        for _ in range(self.epochs):
            errors = self.predict_proba(features) - labels
            self.weights -= self.learning_rate * features.T @ errors / labels.shape[0]
            self.bias -= self.learning_rate * float(errors.mean())
        return self

    def predict_proba(self, features: FloatArray) -> FloatArray:
        """Return the probability of the positive class for each row."""
        logits = features @ self.weights + self.bias
        return np.asarray(1.0 / (1.0 + np.exp(-logits)), dtype=np.float64)

    def predict(self, features: FloatArray) -> IntArray:
        """Return 0/1 predictions for each row."""
        return (self.predict_proba(features) >= 0.5).astype(np.int64)

    def accuracy(self, features: FloatArray, labels: IntArray) -> float:
        """Return the fraction of rows predicted correctly."""
        return float((self.predict(features) == labels).mean())

    def to_dict(self) -> ModelState:
        """Return JSON-serialisable state; never pickle model artifacts."""
        return {
            "learning_rate": self.learning_rate,
            "epochs": self.epochs,
            "seed": self.seed,
            "weights": self.weights.tolist(),
            "bias": self.bias,
        }

    @classmethod
    def from_dict(cls, payload: ModelState) -> Self:
        """Rebuild a model from :meth:`to_dict` output."""
        return cls(
            learning_rate=payload["learning_rate"],
            epochs=payload["epochs"],
            seed=payload["seed"],
            weights=np.asarray(payload["weights"], dtype=np.float64),
            bias=payload["bias"],
        )
