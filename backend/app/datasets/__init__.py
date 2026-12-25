"""The databases a person can choose from. Pages send their choice in the X-Dataset header."""
from typing import Annotated, Literal

from fastapi import Depends, Header

from app.datasets.base import Dataset
from app.datasets.chinook import CHINOOK
from app.datasets.shop import SHOP

DATASETS = {dataset.key: dataset for dataset in (SHOP, CHINOOK)}
DatasetKey = Literal["shop", "chinook"]


def get_dataset(x_dataset: Annotated[DatasetKey, Header()] = "shop") -> Dataset:
    return DATASETS[x_dataset]


ChosenData = Annotated[Dataset, Depends(get_dataset)]
