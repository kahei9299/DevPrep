## Approach

Split the path by `/`. Use a stack (vector) of directory names. Skip empty segments and `.`. For `..`, pop the stack if non-empty. Join remaining segments with `/` prefix.

## Complexity Analysis

- **Time Complexity:** O(n) where n is the path length.
- **Space Complexity:** O(n) for the stack of directory names.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <sstream>
using namespace std;

class Solution {
public:
    string simplifyPath(string path) {
        vector<string> parts;
        istringstream ss(path);
        string token;
        while (getline(ss, token, '/')) {
            if (token.empty() || token == ".") continue;
            if (token == "..") {
                if (!parts.empty()) parts.pop_back();
            } else {
                parts.push_back(token);
            }
        }
        string result;
        for (auto& p : parts) {
            result += '/';
            result += p;
        }
        return result.empty() ? "/" : result;
    }
};
```

## Important Edge Cases

- Root path `/` — returns `/`.
- Multiple consecutive slashes `///a//b` — treated as single separators.
- `..` at root level — stays at root.
