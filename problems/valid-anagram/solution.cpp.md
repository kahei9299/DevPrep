## Approach

Count character frequencies in both strings. If the frequency arrays match, the strings are anagrams.

## Complexity Analysis

- **Time Complexity:** O(n) where n is the string length
- **Space Complexity:** O(1) — fixed 26-character frequency array

## C++20 Implementation

```cpp
#include <string>
#include <array>
using namespace std;

class Solution {
public:
    bool isAnagram(string s, string t) {
        if (s.size() != t.size()) return false;
        array<int, 26> freq{};
        for (char c : s) freq[c - 'a']++;
        for (char c : t) freq[c - 'a']--;
        for (int f : freq) if (f != 0) return false;
        return true;
    }
};
```

## Important Edge Cases

- Different lengths: immediately false
- Empty strings: both empty are anagrams
- Single character: equal characters are anagrams
