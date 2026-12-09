## Approach

Encode each string as `length + '#' + content`. To decode, parse the length before each '#', then read that many characters. This handles any characters including '#' in the content.

## Complexity Analysis

- **Time Complexity:** O(n) where n is total character count
- **Space Complexity:** O(n)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Codec {
public:
    string encode(vector<string>& strs) {
        string encoded;
        for (auto& s : strs) {
            encoded += to_string(s.size()) + '#' + s;
        }
        return encoded;
    }

    vector<string> decode(string s) {
        vector<string> result;
        int i = 0;
        while (i < (int)s.size()) {
            int j = s.find('#', i);
            int len = stoi(s.substr(i, j - i));
            result.push_back(s.substr(j + 1, len));
            i = j + 1 + len;
        }
        return result;
    }
};

class Solution {
public:
    vector<string> solve(vector<string>& strs) {
        Codec codec;
        return codec.decode(codec.encode(strs));
    }
};
```

## Important Edge Cases

- Empty string list: encodes to empty string
- Strings containing '#': handled because length prefix determines boundaries
- Empty strings in the list: encoded as "0#"
