# Selected Publications {#selected-publications}

{% comment %}
  每篇论文对应一个 _papers/*.md 文件，按 order 排序。
  image_size 可填图片的 [宽, 高]，用于加载前占位。通讯作者姓名后加 ✉。
{% endcomment %}

{% assign selected_papers = site.papers | sort: "order" %}
{% for paper in selected_papers %}
{% include paper-box.html paper=paper %}
{% endfor %}
