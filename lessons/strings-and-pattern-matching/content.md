Strings are one of the most common data types in programming and interviews. Under the hood, they are character arrays — but immutability semantics and pattern matching algorithms add layers of complexity that every interview candidate must understand.

**Prerequisites:** Arrays and memory layout. Basic understanding of hash functions is helpful for Rabin-Karp.

## Strings as Arrays

A **string** is a sequence of characters stored contiguously in memory. In most languages, strings support indexed access just like arrays:

```python
s = "hello"
print(s[0])   # 'h'
print(s[-1])  # 'o'
print(len(s)) # 5
```

| Language | Type | Encoding | Indexed access |
|----------|------|----------|----------------|
| C | `char[]` / `char*` | ASCII or UTF-8 (by convention) | O(1) byte access |
| C++ | `std::string` | Implementation-defined (usually UTF-8) | O(1) byte access |
| Python | `str` | Unicode (UTF-8 internal in CPython 3.12+) | O(1) code point access |
| Java | `String` | UTF-16 | O(1) char access |

The array nature of strings means array techniques — two pointers, sliding window, binary search on sorted character arrays — apply directly.

<details>
<summary>Deep dive: Unicode and variable-width encodings</summary>

UTF-8 uses 1–4 bytes per character. This means `s[i]` in C/C++ accesses the i-th byte, not the i-th character. Iterating by Unicode code point requires decoding. Python 3 abstracts this away — `s[i]` always returns the i-th code point in O(1) time (CPython uses a flexible internal representation: Latin-1, UCS-2, or UCS-4 depending on the highest code point in the string).

In interviews, strings are almost always ASCII. But knowing that "string length" can mean different things (bytes vs. code points vs. grapheme clusters) demonstrates depth.

</details>

## Immutability and Memory

The most important distinction between strings and raw character arrays is **immutability** in many languages.

| Language | Mutable? | Consequence |
|----------|----------|-------------|
| Python | No | Every modification creates a new string |
| Java | No | Use `StringBuilder` for repeated mutation |
| C++ | Yes | `std::string` supports in-place modification |
| C | Yes | Direct `char[]` manipulation |

**Why immutability matters:**

When a string is immutable, operations that appear to modify it actually allocate a new string and copy characters. This has significant performance implications:

```python
# O(n²) worst case — each += may copy the entire string
result = ""
for word in words:
    result += word

# O(n) — join computes total length, allocates once, copies once
result = "".join(words)
```

The O(n²) trap is one of the most common performance pitfalls in interviews. Interviewers frequently test whether candidates understand why repeated string concatenation is expensive.

<details>
<summary>Deep dive: CPython's string concatenation optimization</summary>

CPython (the reference Python implementation) has an optimization: when the string being concatenated has a reference count of 1, `+=` can resize the buffer in-place, avoiding the copy. This makes simple loops like `s += ch` effectively O(n) in CPython. However, this is an implementation detail — PyPy, Jython, and IronPython may not implement it. The language specification makes no guarantees. In interviews, always state the worst-case O(n²) complexity and recommend `join()`.

</details>

## Common String Operations

| Operation | Python | Time complexity | Notes |
|-----------|--------|----------------|-------|
| Access `s[i]` | `s[i]` | O(1) | |
| Slice `s[i:j]` | `s[i:j]` | O(j − i) | Creates a new string |
| Concatenate | `s + t` | O(\|s\| + \|t\|) | New allocation |
| Find substring | `s.find(t)` | O(\|s\| × \|t\|) worst | CPython uses a mix of algorithms |
| Replace | `s.replace(old, new)` | O(\|s\| × \|old\|) worst | Scans and rebuilds |
| Split | `s.split(sep)` | O(\|s\|) | Returns list of new strings |
| Join | `sep.join(parts)` | O(total length) | Single allocation |
| Reverse | `s[::-1]` | O(\|s\|) | New string (immutable) |

**Key insight:** Most string operations in Python and Java are O(n) or worse because they create new strings. In C++, operations like `append()`, `insert()`, and `erase()` can modify the string in-place, avoiding allocation overhead.

```python
# Common idiom: character frequency counting
from collections import Counter
freq = Counter("mississippi")
# Counter({'i': 4, 's': 4, 'p': 2, 'm': 1})
```

## Pattern Matching Algorithms

Pattern matching — finding all occurrences of a pattern string p (length m) in a text string t (length n) — is a fundamental problem.

### Naive (brute-force) — O(nm) worst case

Try every possible starting position in the text and compare character by character:

```python
def naive_search(text, pattern):
    n, m = len(text), len(pattern)
    positions = []
    for i in range(n - m + 1):
        if text[i:i+m] == pattern:
            positions.append(i)
    return positions
```

Worst case: pattern "aaa...ab" in text "aaa...aaa" — every starting position requires m comparisons before the mismatch at the last character.

### KMP (Knuth-Morris-Pratt) — O(n + m)

KMP avoids re-examining text characters by precomputing a **failure function** (also called the prefix function) from the pattern. The failure function `f[i]` stores the length of the longest proper prefix of `pattern[0..i]` that is also a suffix.

```python
def kmp_search(text, pattern):
    n, m = len(text), len(pattern)
    if m == 0:
        return []

    # Build failure function
    fail = [0] * m
    j = 0
    for i in range(1, m):
        while j > 0 and pattern[i] != pattern[j]:
            j = fail[j - 1]
        if pattern[i] == pattern[j]:
            j += 1
        fail[i] = j

    # Search
    positions = []
    j = 0
    for i in range(n):
        while j > 0 and text[i] != pattern[j]:
            j = fail[j - 1]
        if text[i] == pattern[j]:
            j += 1
        if j == m:
            positions.append(i - m + 1)
            j = fail[j - 1]
    return positions
```

**When KMP matters:** The naive algorithm is often fast enough in practice (average case is close to O(n) for random text). KMP's advantage shows with pathological inputs where the naive approach degrades to O(nm) — common in competitive programming and when matching patterns with repeated structure.

### Rabin-Karp — O(n + m) expected

Rabin-Karp uses a **rolling hash** to compare the pattern hash with each substring hash in O(1) time. Only when hashes match does it verify character by character.

```python
def rabin_karp(text, pattern, base=256, mod=10**9+7):
    n, m = len(text), len(pattern)
    if m > n:
        return []

    # Precompute base^(m-1) mod p
    h = pow(base, m - 1, mod)
    p_hash = t_hash = 0
    for i in range(m):
        p_hash = (p_hash * base + ord(pattern[i])) % mod
        t_hash = (t_hash * base + ord(text[i])) % mod

    positions = []
    for i in range(n - m + 1):
        if p_hash == t_hash and text[i:i+m] == pattern:
            positions.append(i)
        if i < n - m:
            t_hash = (t_hash - ord(text[i]) * h) * base + ord(text[i + m])
            t_hash %= mod
    return positions
```

**Trade-offs:** Rabin-Karp is O(n + m) expected but O(nm) worst case (hash collisions force character-by-character verification). Its real advantage is **multi-pattern search**: checking for any of k patterns simultaneously by comparing against k hash values costs O(n × k) expected time — better than running KMP k times.

<details>
<summary>Deep dive: Choosing a good hash function</summary>

The rolling hash uses polynomial hashing: `h(s) = s[0]×b^(m-1) + s[1]×b^(m-2) + ... + s[m-1]`, computed modulo a large prime. The choice of base and modulus affects collision probability:

- **Base:** Typically 256 (number of ASCII characters) or a prime like 31.
- **Modulus:** A large prime (e.g., 10^9 + 7). Larger moduli reduce collision probability.
- **Double hashing:** Using two independent hash functions makes false positives extremely unlikely (probability ≈ 1/p₁ × 1/p₂).

The expected number of spurious hash matches for random text is n/q where q is the modulus. For q = 10^9 + 7 and n = 10^6, this is about 0.001 — negligible.

</details>

## Interview Patterns

### Pattern 1: Anagram and permutation checking

Compare character frequencies of two strings. Two strings are anagrams if and only if they have identical character frequency distributions.

```python
from collections import Counter
def is_anagram(s, t):
    return Counter(s) == Counter(t)
```

### Pattern 2: Substring search with constraints

Sliding window over a string, tracking character frequencies to find substrings meeting certain criteria (e.g., minimum window substring, longest substring without repeating characters).

```python
def length_of_longest_unique_substring(s):
    seen = {}
    left = max_len = 0
    for right, ch in enumerate(s):
        if ch in seen and seen[ch] >= left:
            left = seen[ch] + 1
        seen[ch] = right
        max_len = max(max_len, right - left + 1)
    return max_len
```

### Pattern 3: Palindrome techniques

- **Two pointers from center:** Expand outward to find the longest palindromic substring in O(n²) time.
- **Two pointers from edges:** Check if a string is a palindrome in O(n) time.

```python
def longest_palindrome(s):
    def expand(l, r):
        while l >= 0 and r < len(s) and s[l] == s[r]:
            l -= 1
            r += 1
        return s[l+1:r]

    best = ""
    for i in range(len(s)):
        odd = expand(i, i)
        even = expand(i, i + 1)
        best = max(best, odd, even, key=len)
    return best
```

### Common pitfalls

1. **Forgetting immutability costs:** Building strings with `+=` in a loop is O(n²) in the worst case.
2. **Off-by-one in slicing:** `s[i:j]` excludes index j. `s.find(p)` returns -1, not raising an exception, on failure.
3. **Case sensitivity:** Normalize with `.lower()` or `.upper()` before comparison when the problem says "case-insensitive."
4. **Empty string edge cases:** The empty string is a substring of every string. `"".find("") == 0`.
