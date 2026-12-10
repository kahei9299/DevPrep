pandas is the standard library for tabular data manipulation in Python. Built on top of NumPy, it provides labeled data structures (Series and DataFrame) that handle alignment, missing data, and grouped operations automatically. Understanding its indexing model and performance characteristics is essential for quantitative development.

**Prerequisites:** Basic Python, familiarity with NumPy arrays.

## Series and Index

A **Series** is a one-dimensional labeled array. It wraps a NumPy array and pairs each element with an index label.

```python
import pandas as pd
prices = pd.Series([100.5, 101.2, 99.8], index=['2024-01-01', '2024-01-02', '2024-01-03'])
prices['2024-01-02']  # 101.2 — label-based access
```

The index enables **automatic alignment**: when two Series are combined in an arithmetic operation, pandas matches elements by label, not position. Labels present in only one Series produce `NaN` in the result.

```python
a = pd.Series([1, 2, 3], index=['x', 'y', 'z'])
b = pd.Series([10, 20], index=['y', 'z'])
a + b  # x: NaN, y: 12.0, z: 23.0
```

This alignment-by-label behavior prevents a large class of bugs when combining time series or datasets with different coverage.

<details>
<summary>Deep dive: Index types and performance</summary>

pandas provides specialized index types: `RangeIndex` (default, memory-efficient), `DatetimeIndex` (time series operations, resampling), `MultiIndex` (hierarchical indexing), and `CategoricalIndex` (low-cardinality labels). The index is immutable — once created, its labels cannot be changed in place. Use `df.set_index()` or `df.reset_index()` to change the index.

Lookups on a monotonic (sorted) index use binary search (O(log n)). On an unsorted index, pandas falls back to a hash table lookup (O(1) amortized but with higher constant overhead for construction). For repeated lookups, sorting the index first can improve performance.

</details>

## DataFrame Structure

A **DataFrame** is a two-dimensional labeled data structure — essentially a dict of Series sharing a common index. Each column is a Series, and the DataFrame has both a row index and column labels.

```python
df = pd.DataFrame({
    'symbol': ['AAPL', 'GOOG', 'MSFT'],
    'price':  [150.0, 140.0, 380.0],
    'volume': [1000, 800, 1200]
})
```

Internally, each column is stored as a contiguous NumPy array. This column-oriented storage means column operations (sum, mean, vectorized math) are fast, while row-wise iteration is slow.

Key properties:
- `df.shape` — (rows, columns) tuple
- `df.dtypes` — dtype of each column
- `df.columns` — column labels
- `df.index` — row labels
- `df.values` — underlying NumPy array (use `df.to_numpy()` in modern pandas)

<details>
<summary>Deep dive: BlockManager and memory layout</summary>

Internally, pandas groups columns of the same dtype into 2D NumPy arrays called "blocks" managed by a `BlockManager`. A DataFrame with 10 float columns and 2 string columns has two blocks: one float64 block (10 x n) and one object block (2 x n). This consolidation allows vectorized operations across same-dtype columns. The `BlockManager` is an implementation detail that may change — pandas 2.0 began experimenting with per-column storage backed by Arrow arrays via `ArrowDtype`.

</details>

## Indexing with loc and iloc

pandas provides two primary indexers, and confusing them is a frequent source of bugs:

| Indexer | Selection type | Slice behavior |
|---------|---------------|----------------|
| `.loc[]` | **Label-based** | Inclusive of both endpoints |
| `.iloc[]` | **Position-based** (0-indexed) | Exclusive of stop (like Python) |

```python
df = pd.DataFrame({'a': [10, 20, 30, 40]}, index=[2, 0, 1, 3])
df.loc[0:1]    # Rows with labels 0 through 1 (inclusive): rows at label 0 and label 1
df.iloc[0:2]   # Rows at positions 0 and 1: first two rows (labels 2 and 0)
```

**Boolean indexing** selects rows matching a condition:

```python
df.loc[df['a'] > 15]      # Rows where column 'a' exceeds 15
df.loc[df['a'] > 15, 'a'] # Just the values in column 'a' for matching rows
```

**Critical rule for assignment:** Always use `.loc` for setting values, never chained indexing:

```python
# Wrong — may modify a copy, not the original
df[df['a'] > 15]['a'] = 0

# Correct — single indexing operation on the original
df.loc[df['a'] > 15, 'a'] = 0
```

In pandas 2.0+ with Copy-on-Write (opt-in since pandas 2.0, becoming the default in pandas 3.0), chained assignment raises a `ChainedAssignmentError` instead of silently failing.

<details>
<summary>Deep dive: Copy-on-Write in pandas 2.0+</summary>

Prior to pandas 2.0, some indexing operations returned views (sharing memory with the original) and others returned copies, with no easy way to predict which. The `SettingWithCopyWarning` attempted to flag dangerous patterns but had many false positives and negatives.

pandas 2.0 introduced Copy-on-Write (CoW): every indexing operation behaves as if it returns a copy, but actual copying is deferred until a mutation occurs. This means `df2 = df[['a', 'b']]` shares memory with `df` until `df2['a'] = 0` triggers a copy of just the modified column. CoW eliminates the entire category of "did I get a view or a copy?" bugs.

</details>

## GroupBy Operations

The `groupby()` method implements the **split-apply-combine** pattern:

1. **Split** the DataFrame into groups based on one or more keys
2. **Apply** a function to each group independently
3. **Combine** the results into a new data structure

```python
df = pd.DataFrame({
    'sector': ['tech', 'fin', 'tech', 'fin', 'tech'],
    'return_pct': [2.5, -1.0, 1.8, 0.5, -0.3]
})

# agg: one row per group
df.groupby('sector')['return_pct'].agg(['mean', 'std'])

# transform: broadcast result back to original shape
df['sector_mean'] = df.groupby('sector')['return_pct'].transform('mean')

# filter: keep groups meeting a condition
df.groupby('sector').filter(lambda g: g['return_pct'].mean() > 0)
```

**`agg()` vs `transform()`:** `agg()` reduces each group to a single value (output has one row per group). `transform()` returns a Series the same length as the input, broadcasting the group result to every member of the group. Use `transform()` when the result needs to align with the original DataFrame (e.g., "subtract each value's group mean").

<details>
<summary>Deep dive: GroupBy internals and performance</summary>

pandas groups by sorting or hashing the key column(s). For a column with few unique values, hashing is fast. For many unique values, sorting-based grouping may be more cache-friendly.

Named aggregation provides clean syntax for multi-column results:

```python
df.groupby('sector').agg(
    avg_ret=('return_pct', 'mean'),
    max_ret=('return_pct', 'max'),
    count=('return_pct', 'size')
)
```

Avoid `apply()` with custom Python functions when a built-in aggregation exists — built-in aggregations (`sum`, `mean`, `std`, `min`, `max`, `count`, `size`, `first`, `last`) are implemented in Cython and are 10-100x faster than a Python-level `apply`.

</details>

## Merging and Joining

`pd.merge()` combines two DataFrames by matching rows on key columns, analogous to SQL joins:

```python
trades = pd.DataFrame({'symbol': ['AAPL', 'GOOG'], 'qty': [100, 50]})
prices = pd.DataFrame({'symbol': ['AAPL', 'MSFT'], 'price': [150, 380]})

pd.merge(trades, prices, on='symbol', how='inner')
# Only AAPL — the only symbol in both DataFrames
```

The four join types:

| `how=` | Keeps | Unmatched rows |
|--------|-------|----------------|
| `'inner'` | Only matching keys | Dropped |
| `'left'` | All left rows | Right columns become NaN |
| `'right'` | All right rows | Left columns become NaN |
| `'outer'` | All rows from both | NaN where no match |

When both DataFrames have columns with the same name (other than the key), pandas adds suffixes (`_x`, `_y`) to disambiguate. Control this with the `suffixes` parameter.

**Index-based joins:** Use `df.join()` or pass `left_index=True` / `right_index=True` to `pd.merge()` to join on row indices instead of columns.

<details>
<summary>Deep dive: Merge performance and many-to-many</summary>

`pd.merge()` uses hash-based joining internally. For sorted keys, `pd.merge_asof()` provides efficient "as-of" joins useful in time series (e.g., match each trade to the most recent quote). Its time complexity is O(n + m) for pre-sorted inputs.

Beware **many-to-many** merges: if key 'AAPL' appears 3 times in the left and 4 times in the right, the result has 12 rows for that key (Cartesian product). This can silently explode the output size. Always check for duplicate keys with `df.duplicated(subset=['key'])` before merging if one-to-one or one-to-many semantics are expected. Use `validate='one_to_one'` or `validate='one_to_many'` to enforce this.

</details>

## Common Pitfalls and Performance

### Chained assignment

The most common pandas bug. As covered in the indexing section, never use `df[mask][col] = value`. Always use `df.loc[mask, col] = value`.

### NaN propagation

NaN propagates through most operations: `NaN + 1 = NaN`, `NaN == NaN` is `False`. Use `pd.isna()` or `df.dropna()` / `df.fillna()` to handle missing data explicitly.

```python
df['a'].sum()       # Skips NaN by default
df['a'].sum(min_count=1)  # Returns NaN if all values are NaN
```

### Mixed dtypes

A column containing both integers and NaN becomes float64 (since NaN is a float). Use `pd.Int64Dtype()` (nullable integer) to preserve integer semantics with missing values.

### Performance hierarchy

From fastest to slowest for row-wise operations:

1. **Vectorized NumPy/pandas operations** — C-level loops, no Python overhead
2. **`.apply()` with built-in functions** — Cython-optimized
3. **`.apply()` with custom Python functions** — Python function call per row/group
4. **`itertuples()`** — Python-level iteration, returns namedtuples
5. **`iterrows()`** — Python-level iteration, returns Series per row (slow due to Series construction)
6. **`iloc` in a for loop** — worst: index validation overhead per access

```python
# 10x-100x difference between these approaches for 1M rows:
df['c'] = df['a'] * df['b']                                    # ~1ms (vectorized)
df['c'] = df.apply(lambda r: r['a'] * r['b'], axis=1)          # ~1s  (apply)
```

**Rule of thumb:** If an operation can be expressed as column arithmetic or a built-in aggregation, use vectorized operations. Resort to `apply()` only when the logic genuinely requires Python control flow per row.

<details>
<summary>Deep dive: Memory optimization</summary>

Large DataFrames benefit from dtype optimization. Default integer columns use int64 (8 bytes per value). If values fit in int16 or int32, use `df['col'] = df['col'].astype('int32')` to halve memory. Similarly, low-cardinality string columns should use `df['col'] = df['col'].astype('category')` — this stores each unique value once and uses integer codes for each row.

`df.memory_usage(deep=True)` shows actual memory consumption including string contents (the default excludes object internals).

</details>
