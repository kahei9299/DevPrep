NumPy is the foundation of numerical computing in Python. Its `ndarray` type provides efficient storage and fast element-wise operations on homogeneous data, making it essential for quantitative finance, scientific computing, and machine learning pipelines.

**Prerequisites:** Familiarity with Python lists, basic understanding of memory layout concepts.

## The ndarray Object

The core of NumPy is the **ndarray** (n-dimensional array): a fixed-size, contiguous block of memory holding elements of a single data type. Unlike Python lists, which store pointers to scattered heap objects, an ndarray stores raw values packed together — enabling fast iteration in compiled C code.

Key attributes:

```python
import numpy as np
a = np.array([[1, 2, 3], [4, 5, 6]], dtype=np.float64)
a.shape      # (2, 3) — 2 rows, 3 columns
a.dtype      # float64 — 8 bytes per element
a.ndim       # 2 — number of dimensions
a.size       # 6 — total number of elements
a.strides    # (24, 8) — bytes to step in each dimension
a.itemsize   # 8 — bytes per element
```

**Strides** describe how many bytes to advance in memory to move one step along each axis. For this 2×3 C-order array of float64: moving one column (last axis) advances 8 bytes; moving one row (first axis) skips 3 elements × 8 bytes = 24 bytes.

<details>
<summary>Deep dive: Memory model and the buffer protocol</summary>

An ndarray is a thin Python object wrapping a raw data buffer. The array metadata (shape, strides, dtype) is stored separately from the data. This separation enables **views**: multiple array objects can share the same data buffer with different shapes, strides, or offsets.

The underlying buffer is exposed via Python's buffer protocol (`memoryview`), allowing zero-copy interop with other libraries (PIL, ctypes, Cython). The `__array_interface__` and `__array_struct__` attributes provide C-level access to the buffer pointer, shape, and strides.

Memory allocation: NumPy uses `PyDataMem_NEW` (which wraps `malloc`) for array data. For large arrays, this typically uses `mmap` on Linux. Arrays smaller than a few hundred bytes may come from Python's object allocator. The data pointer is aligned to 64 bytes by default (NumPy ≥ 1.20), enabling SIMD operations.

</details>

## Data Types and Type Promotion

Every ndarray has a **dtype** that defines the type, size, and byte order of each element. Common dtypes:

| dtype | Size | Use case |
|-------|------|----------|
| `np.float64` | 8 bytes | Default for floats. Standard for financial calculations. |
| `np.float32` | 4 bytes | Half the memory; used in GPU computing and large datasets where precision suffices. |
| `np.int64` | 8 bytes | Default for integers on 64-bit systems. |
| `np.int32` | 4 bytes | Saves memory when values fit in ±2 billion. |
| `np.bool_` | 1 byte | Boolean masks for filtering. |
| `np.complex128` | 16 bytes | Complex numbers (two float64). |

**Type promotion** occurs when operations combine arrays of different dtypes. NumPy promotes to the smallest type that can represent both without loss:

```python
np.array([1], dtype=np.int32) + np.array([1.0], dtype=np.float64)
# Result dtype: float64 (int32 fits losslessly in float64)

np.array([1], dtype=np.int64) + np.array([1.0], dtype=np.float32)
# Result dtype: float64 (int64 doesn't fit in float32; promote both)
```

**Structured arrays** store heterogeneous records in contiguous memory:

```python
dt = np.dtype([('name', 'U10'), ('price', 'f8'), ('volume', 'i8')])
trades = np.array([('AAPL', 150.25, 1000000)], dtype=dt)
trades['price']  # array([150.25])
```

<details>
<summary>Deep dive: Endianness and platform-dependent types</summary>

Dtypes include byte order: `>f8` is big-endian float64, `<f8` is little-endian. `np.float64` uses the system's native byte order. When loading data from files produced on a different architecture, byte swapping may be needed: `a.byteswap().newbyteorder()`.

The types `np.int_`, `np.float_`, and `np.intp` are platform-dependent (typically int64/float64 on 64-bit systems). For portable code, use explicit sizes like `np.int64`.

</details>

## Vectorized Operations

**Vectorization** means expressing operations on entire arrays instead of looping over individual elements. NumPy executes vectorized operations in compiled C, avoiding Python's per-element overhead (bytecode dispatch, type checking, reference counting).

```python
# Slow: Python loop
result = []
for i in range(len(a)):
    result.append(a[i] * b[i] + c[i])

# Fast: vectorized
result = a * b + c  # single C-level loop, no Python objects created per element
```

The speedup is typically 50–200× for large arrays. The gain comes from:

1. **No per-element Python overhead.** The C loop operates on raw float64 values, not Python objects.
2. **Contiguous memory access.** Sequential reads/writes exploit CPU cache prefetching.
3. **SIMD instructions.** NumPy's inner loops are compiled with SSE2/AVX support where available.
4. **BLAS/LAPACK for linear algebra.** `np.dot`, `@`, and `np.linalg` functions dispatch to optimised BLAS implementations (OpenBLAS, MKL).

**Universal functions (ufuncs)** are NumPy's mechanism for element-wise operations. `np.add`, `np.multiply`, `np.sin`, and `np.exp` are all ufuncs. The `+`, `*`, etc. operators on arrays dispatch to ufuncs.

```python
np.add(a, b)         # same as a + b
np.multiply(a, b)    # same as a * b
np.where(a > 0, a, 0)  # vectorized conditional
```

<details>
<summary>Deep dive: When vectorization is not faster</summary>

Vectorization has overhead: array creation, type checking, buffer allocation. For very small arrays (< 100 elements), a plain Python loop or list comprehension can be faster because it avoids this setup cost. For operations that cannot be expressed as element-wise or reduction ufuncs (e.g., algorithms with data-dependent branching), `np.vectorize` is a convenience wrapper that still loops in Python — it provides no speed benefit.

Object dtype arrays (`dtype=object`) store Python object pointers, losing all vectorization benefits. Operations on object arrays dispatch Python's `__add__`, `__mul__`, etc., per element.

</details>

## Views, Copies, and Memory Layout

Understanding when NumPy creates views vs copies is critical for both correctness and performance.

**Views** share the underlying data buffer. Modifying a view modifies the original:

```python
a = np.array([10, 20, 30, 40, 50])
b = a[1:4]     # view: b shares a's memory
b[0] = 999     # a is now [10, 999, 30, 40, 50]
```

**Copies** have independent memory:

```python
c = a[[0, 2, 4]]  # fancy indexing → copy
c[0] = -1          # a is unchanged
```

| Operation | View or Copy |
|-----------|-------------|
| Basic slicing (`a[1:4]`, `a[::2]`) | View |
| `reshape()` (contiguous data) | View |
| `transpose()`, `.T` | View |
| `ravel()` (if contiguous) | View |
| Fancy indexing (`a[[1,3]]`) | Copy |
| Boolean indexing (`a[a > 0]`) | Copy |
| `flatten()` | Always copy |
| `copy()` | Always copy |

**Checking:** `np.shares_memory(a, b)` returns True if `a` and `b` overlap in memory. `b.base is a` checks if `b` is directly derived from `a`.

**Memory layout** affects performance for multi-dimensional arrays:

- **C-order (row-major):** Last index varies fastest. Default in NumPy. Row operations are cache-friendly.
- **Fortran-order (column-major):** First index varies fastest. Column operations are cache-friendly.

```python
c_array = np.zeros((1000, 1000), order='C')   # row-major
f_array = np.zeros((1000, 1000), order='F')    # column-major
```

Iterating over columns of a C-order array causes cache misses because consecutive column elements are separated by `ncols × itemsize` bytes. For column-heavy workloads, use `np.asfortranarray()` or `.T` with a copy.

<details>
<summary>Deep dive: Strides and non-contiguous arrays</summary>

Strides make views possible without copying data. A transpose simply swaps the strides:

```python
a = np.zeros((3, 4), dtype=np.float64)  # strides: (32, 8)
b = a.T                                  # strides: (8, 32) — no data copied
```

Non-contiguous arrays arise from slicing with a step: `a[::2]` has stride `2 × itemsize`. Some operations (like `reshape`) cannot create a view of non-contiguous data and will copy instead.

The `.flags` attribute reports memory layout:

```python
a.flags.c_contiguous   # True if C-order contiguous
a.flags.f_contiguous   # True if Fortran-order contiguous
a.flags.owndata        # True if array owns its data (not a view)
```

</details>

## Broadcasting

**Broadcasting** allows NumPy to perform operations on arrays of different shapes without explicitly copying data. The rules:

1. **Align shapes from the right.** Pad the shorter shape with 1s on the left.
2. **Compare each dimension.** Dimensions are compatible if they are equal or one of them is 1.
3. **Stretch dimensions of size 1** to match the other array's size along that axis. No data is copied — NumPy uses strides of 0 internally.
4. If any dimension pair is incompatible (neither equal nor 1), raise `ValueError`.

Examples:

```python
# (3, 4) + (4,) → (3, 4) + (1, 4) → (3, 4)
a = np.ones((3, 4))
b = np.array([1, 2, 3, 4])
c = a + b  # b is broadcast across rows

# (3, 1) + (1, 4) → (3, 4)
col = np.array([[1], [2], [3]])     # shape (3, 1)
row = np.array([[10, 20, 30, 40]])  # shape (1, 4)
result = col + row  # shape (3, 4), outer-product-like addition

# Incompatible: (3,) + (4,) → ValueError
# Neither is 1, and 3 ≠ 4
```

**Common broadcasting idiom** — subtracting the column mean:

```python
data = np.random.randn(100, 5)        # 100 rows × 5 columns
means = data.mean(axis=0)             # shape (5,)
centered = data - means               # (100, 5) - (5,) → broadcast
```

<details>
<summary>Deep dive: Broadcasting internals — zero strides</summary>

Broadcasting does not physically copy data. When a dimension of size 1 is broadcast, NumPy sets the stride for that dimension to 0. The ufunc inner loop reads the same value repeatedly without advancing the pointer. This means broadcasting a scalar across a million-element array uses O(1) extra memory, not O(n).

You can observe this:

```python
a = np.array([1, 2, 3])  # shape (3,), strides (8,)
b = np.broadcast_to(a, (4, 3))  # shape (4, 3), strides (0, 8)
# b.strides[0] is 0: "stepping" along axis 0 reads the same row
```

`np.broadcast_to` creates a read-only view. Attempting to write raises `ValueError`. To get a writable copy, use `np.broadcast_to(...).copy()`.

</details>

## Interview Patterns

NumPy questions in quantitative interviews typically test understanding of memory layout, vectorization, and broadcasting — not just API familiarity.

### Pattern 1: Vectorize a loop

Given a Python loop over array elements, rewrite it using NumPy operations:

```python
# Loop: compute pairwise Euclidean distances
# O(n²) in Python, but vectorized version avoids Python loop overhead
diffs = X[:, np.newaxis, :] - X[np.newaxis, :, :]  # (n, n, d)
dists = np.sqrt((diffs ** 2).sum(axis=2))            # (n, n)
```

### Pattern 2: Memory layout for performance

When asked about matrix operation performance, consider whether the access pattern matches the memory layout. Column operations on C-order arrays and row operations on Fortran-order arrays cause cache misses.

### Pattern 3: Boolean masks as vectorized filters

```python
# Select stocks with positive returns exceeding threshold
mask = (returns > 0) & (returns < cap)  # vectorized boolean
selected = prices[mask]                  # fancy indexing (copy)
```

### Pattern 4: Avoiding copies in hot paths

In performance-critical code, prefer views over copies:

```python
# Avoid: creates a copy on every call
def process_window(data, start, end):
    window = data[start:end].copy()  # unnecessary copy
    return window.mean()

# Better: slice is already a view
def process_window(data, start, end):
    return data[start:end].mean()
```

### Common pitfalls

1. **Modifying a view unintentionally.** Pass `.copy()` when the caller should not see mutations.
2. **Broadcasting shape errors.** A (3,) array is not the same as a (3, 1) array. Use `a[:, np.newaxis]` or `a.reshape(-1, 1)` to add dimensions.
3. **Integer overflow.** `np.int32` overflows silently: `np.int32(2**31 - 1) + np.int32(1)` wraps to `-2147483648`.
4. **Assuming contiguity.** After transpose or non-unit-stride slicing, the array may not be contiguous. Functions expecting contiguous input (some BLAS routines) will silently copy.
