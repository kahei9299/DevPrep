## Approach

Map each digit to its corresponding letters. Backtrack through the digits, appending each possible letter at each position and recursing.

## Complexity Analysis

- **Time Complexity:** O(4^n × n), where n is the number of digits — at most 4 letters per digit.
- **Space Complexity:** O(n) recursion depth.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<string> letterCombinations(string digits) {
        if (digits.empty()) return {};
        const string mapping[] = {"", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"};
        vector<string> result;
        string cur;
        auto bt = [&](auto&& self, int i) -> void {
            if (i == (int)digits.size()) { result.push_back(cur); return; }
            for (char c : mapping[digits[i] - '0']) {
                cur += c;
                self(self, i + 1);
                cur.pop_back();
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- Empty string → empty result (not a list containing "").
- Single digit → list of its mapped characters.
- Digits 7 and 9 have 4 letters each.
