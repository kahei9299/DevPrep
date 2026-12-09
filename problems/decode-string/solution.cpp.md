## Approach

Use two stacks: one for repeat counts and one for the string built so far. When hitting a digit, parse the full number. On `[`, push the current string and count. On `]`, pop and repeat the current segment, prepending the saved prefix. Otherwise append the character.

## Complexity Analysis

- **Time Complexity:** O(n · maxRepeat) where n is the encoded length.
- **Space Complexity:** O(n) for the stacks and intermediate strings.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    string decodeString(string s) {
        vector<string> strStack;
        vector<int> countStack;
        string cur;
        int num = 0;
        for (char c : s) {
            if (c >= '0' && c <= '9') {
                num = num * 10 + (c - '0');
            } else if (c == '[') {
                strStack.push_back(cur);
                countStack.push_back(num);
                cur.clear();
                num = 0;
            } else if (c == ']') {
                string prev = strStack.back(); strStack.pop_back();
                int rep = countStack.back(); countStack.pop_back();
                for (int i = 0; i < rep; i++) prev += cur;
                cur = prev;
            } else {
                cur += c;
            }
        }
        return cur;
    }
};
```

## Important Edge Cases

- Nested encoding like `2[a3[b]]` → `abbbabbb`.
- Multi-digit counts like `100[a]`.
- No encoding — plain string returned as-is.
