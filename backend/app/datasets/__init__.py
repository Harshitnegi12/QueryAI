"""The databases. Pages send the one they use in the X-Dataset header.

The website shows only Chinook until SHOW_SHOP is set in frontend/src/data/datasets.js.
"""
from typing import Annotated, Literal

from fastapi import Depends, Header

from app.datasets.base import Dataset
from app.datasets.chinook import CHINOOK
from app.datasets.shop import SHOP

DATASETS = {dataset.key: dataset for dataset in (CHINOOK, SHOP)}
DatasetKey = Literal["chinook", "shop"]


def get_dataset(x_dataset: Annotated[DatasetKey, Header()] = "chinook") -> Dataset:
    return DATASETS[x_dataset]


ChosenData = Annotated[Dataset, Depends(get_dataset)]
